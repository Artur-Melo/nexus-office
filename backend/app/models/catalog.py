"""Cache persistente do catálogo de modelos do 9Router.

A fonte da verdade continua sendo o 9Router. Esta tabela existe para abrir a
tela rapidamente e manter o último catálogo conhecido quando o serviço estiver
indisponível. O conteúdo é substituído por inteiro a cada atualização.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Boolean, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin
from app.db.types import UTCDateTime


class ModelCatalogEntry(Base, TimestampMixin):
    __tablename__ = "model_catalog"

    id: Mapped[int] = mapped_column(primary_key=True)
    model_id: Mapped[str] = mapped_column(String(200), nullable=False, unique=True, index=True)
    owned_by: Mapped[str] = mapped_column(String(80), default="", nullable=False, index=True)
    is_combo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    context_length: Mapped[int | None] = mapped_column(Integer, nullable=True)
    max_completion_tokens: Mapped[int | None] = mapped_column(Integer, nullable=True)
    capabilities_json: Mapped[str | None] = mapped_column(Text, nullable=True)
    fetched_at: Mapped[datetime] = mapped_column(UTCDateTime, nullable=False, index=True)

    def __repr__(self) -> str:  # pragma: no cover - depuração
        return f"ModelCatalogEntry(model_id={self.model_id!r})"
