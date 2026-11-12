"""Catálogo de modelos: leitura do 9Router, normalização e cache.

O banco é apenas cache. A fonte da verdade é sempre `GET /v1/models` do
9Router. Quando o serviço está indisponível e existe cache, devolvemos o
último catálogo conhecido marcado como `stale`; sem cache, o erro sobe.
"""

from __future__ import annotations

import json
import threading
from datetime import datetime
from typing import Any

from sqlalchemy.orm import Session

from app.db.base import utc_now
from app.models.catalog import ModelCatalogEntry
from app.repositories.catalog import ModelCatalogRepository
from app.schemas.model import ModelCatalogRead, ModelInfo
from app.services.ninerouter import NineRouterClient, NineRouterError


def _as_int(value: Any) -> int | None:
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(value)
    return None


class CatalogService:
    TTL_SECONDS = 300
    _refresh_lock = threading.Lock()

    def __init__(self, db: Session, client: NineRouterClient) -> None:
        self.db = db
        self.client = client
        self.repo = ModelCatalogRepository(db)

    def list_models(
        self,
        search: str | None = None,
        provider: str | None = None,
        refresh: bool = False,
    ) -> ModelCatalogRead:
        fetched_at = self.repo.latest_fetched_at()
        stale = False
        error_message: str | None = None

        if refresh or not self._is_fresh(fetched_at):
            with self._refresh_lock:
                fetched_at = self.repo.latest_fetched_at()
                if refresh or not self._is_fresh(fetched_at):
                    try:
                        raw_models = self.client.list_models()
                        fetched_at = self._replace_cache(raw_models)
                    except NineRouterError as exc:
                        self.db.rollback()
                        if fetched_at is None:
                            raise
                        stale = True
                        error_message = exc.message

        rows = self.repo.list(search=search, provider=provider)
        return ModelCatalogRead(
            models=[self._to_schema(row) for row in rows],
            total=len(rows),
            fetched_at=fetched_at,
            stale=stale,
            error_message=error_message,
        )

    def _replace_cache(self, raw_models: list[dict[str, Any]]) -> datetime:
        now = utc_now()
        entries: list[ModelCatalogEntry] = []
        seen: set[str] = set()
        for raw in raw_models:
            entry = self._normalize(raw)
            if entry is None or entry.model_id in seen:
                continue
            seen.add(entry.model_id)
            entries.append(entry)
        self.repo.replace_all(entries, now)
        self.db.commit()
        return now

    @staticmethod
    def _normalize(raw: dict[str, Any]) -> ModelCatalogEntry | None:
        model_id = raw.get("id")
        if not isinstance(model_id, str) or not model_id.strip():
            return None
        owned_by = raw.get("owned_by")
        owned_by = owned_by.strip() if isinstance(owned_by, str) else ""

        capabilities = raw.get("capabilities")
        capabilities_json = (
            json.dumps(capabilities, ensure_ascii=False, sort_keys=True)
            if isinstance(capabilities, dict)
            else None
        )

        return ModelCatalogEntry(
            model_id=model_id.strip(),
            owned_by=owned_by,
            is_combo=owned_by.lower() == "combo",
            context_length=_as_int(raw.get("context_length")),
            max_completion_tokens=_as_int(raw.get("max_completion_tokens")),
            capabilities_json=capabilities_json,
        )

    @staticmethod
    def _to_schema(row: ModelCatalogEntry) -> ModelInfo:
        capabilities: dict[str, Any] | None = None
        if row.capabilities_json:
            try:
                parsed = json.loads(row.capabilities_json)
            except ValueError:
                parsed = None
            if isinstance(parsed, dict):
                capabilities = parsed
        return ModelInfo(
            id=row.model_id,
            owned_by=row.owned_by,
            is_combo=row.is_combo,
            context_length=row.context_length,
            max_completion_tokens=row.max_completion_tokens,
            capabilities=capabilities,
        )

    def _is_fresh(self, fetched_at: datetime | None) -> bool:
        if fetched_at is None:
            return False
        return (utc_now() - fetched_at).total_seconds() < self.TTL_SECONDS
