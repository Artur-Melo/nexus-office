"""Persistência da configuração da integração com o 9Router."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.integration import SINGLETON_ID, IntegrationSettings


class IntegrationSettingsRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get(self) -> IntegrationSettings | None:
        return self.db.get(IntegrationSettings, SINGLETON_ID)

    def save(self, base_url: str, allow_remote: bool) -> IntegrationSettings:
        settings = self.get()
        if settings is None:
            settings = IntegrationSettings(
                id=SINGLETON_ID,
                base_url=base_url,
                allow_remote=allow_remote,
            )
            self.db.add(settings)
        else:
            settings.base_url = base_url
            settings.allow_remote = allow_remote
        self.db.flush()
        return settings

    def first(self) -> IntegrationSettings | None:
        stmt = select(IntegrationSettings).limit(1)
        return self.db.scalars(stmt).first()
