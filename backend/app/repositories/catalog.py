"""Consultas do cache de catálogo de modelos."""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session

from app.models.catalog import ModelCatalogEntry


class ModelCatalogRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def latest_fetched_at(self) -> datetime | None:
        return self.db.scalar(select(func.max(ModelCatalogEntry.fetched_at)))

    def count(self) -> int:
        return int(self.db.scalar(select(func.count(ModelCatalogEntry.id))) or 0)

    def exists(self, model_id: str) -> bool:
        stmt = select(ModelCatalogEntry.id).where(ModelCatalogEntry.model_id == model_id)
        return self.db.scalars(stmt).first() is not None

    def list(self, search: str | None = None, provider: str | None = None) -> list[ModelCatalogEntry]:
        stmt = select(ModelCatalogEntry).order_by(
            ModelCatalogEntry.is_combo.desc(),
            ModelCatalogEntry.owned_by.asc(),
            ModelCatalogEntry.model_id.asc(),
        )
        if provider and provider.strip():
            stmt = stmt.where(ModelCatalogEntry.owned_by == provider.strip())
        if search and search.strip():
            term = f"%{search.strip().lower()}%"
            stmt = stmt.where(
                or_(
                    func.lower(ModelCatalogEntry.model_id).like(term),
                    func.lower(ModelCatalogEntry.owned_by).like(term),
                )
            )
        return list(self.db.scalars(stmt).all())

    def replace_all(self, entries: list[ModelCatalogEntry], fetched_at: datetime) -> None:
        """Substitui o cache inteiro em uma única transação do serviço."""
        self.db.execute(delete(ModelCatalogEntry))
        for entry in entries:
            entry.fetched_at = fetched_at
            self.db.add(entry)
        self.db.flush()
