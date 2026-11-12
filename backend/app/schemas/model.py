"""Contratos do catálogo de modelos do 9Router."""

from __future__ import annotations

from datetime import datetime
from typing import Any

from pydantic import BaseModel


class ModelInfo(BaseModel):
    id: str
    owned_by: str
    is_combo: bool
    context_length: int | None = None
    max_completion_tokens: int | None = None
    capabilities: dict[str, Any] | None = None


class ModelCatalogRead(BaseModel):
    models: list[ModelInfo]
    total: int
    fetched_at: datetime | None = None
    stale: bool = False
    error_message: str | None = None
