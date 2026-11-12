"""Eventos de atividade do escritório.

Registram apenas fatos ocorridos na aplicação (criação/edição/exclusão de
projetos e agentes). Não há geração de atividade fictícia: se nada aconteceu,
a lista volta vazia.
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, utc_now
from app.db.types import UTCDateTime


class ActivityEvent(Base):
    __tablename__ = "activity_events"

    id: Mapped[int] = mapped_column(primary_key=True)
    kind: Mapped[str] = mapped_column(String(40), nullable=False, index=True)
    entity_type: Mapped[str] = mapped_column(String(20), nullable=False)
    entity_id: Mapped[int | None] = mapped_column(Integer, nullable=True)
    message: Mapped[str] = mapped_column(String(300), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        UTCDateTime,
        default=utc_now,
        nullable=False,
        index=True,
    )

    def __repr__(self) -> str:  # pragma: no cover - depuração
        return f"ActivityEvent(id={self.id!r}, kind={self.kind!r})"
