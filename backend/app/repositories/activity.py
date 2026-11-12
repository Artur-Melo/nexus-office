"""Registro e leitura de atividade real do escritório."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.activity import ActivityEvent


class ActivityRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def add(
        self,
        *,
        kind: str,
        entity_type: str,
        entity_id: int | None,
        message: str,
    ) -> ActivityEvent:
        event = ActivityEvent(
            kind=kind,
            entity_type=entity_type,
            entity_id=entity_id,
            message=message,
        )
        self.db.add(event)
        return event

    def recent(self, limit: int = 8) -> list[ActivityEvent]:
        stmt = (
            select(ActivityEvent)
            .order_by(ActivityEvent.created_at.desc(), ActivityEvent.id.desc())
            .limit(limit)
        )
        return list(self.db.scalars(stmt).all())
