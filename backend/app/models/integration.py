"""Configuração persistida da integração com o 9Router.

A chave de API não fica nesta tabela: ela vive no Windows Credential Manager
(ou na variável de ambiente de fallback). Aqui guardamos apenas o endereço e a
permissão explícita de acesso remoto.
"""

from __future__ import annotations

from sqlalchemy import Boolean, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, TimestampMixin

SINGLETON_ID = 1


class IntegrationSettings(Base, TimestampMixin):
    __tablename__ = "integration_settings"

    id: Mapped[int] = mapped_column(primary_key=True)
    base_url: Mapped[str] = mapped_column(String(300), nullable=False)
    allow_remote: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)

    def __repr__(self) -> str:  # pragma: no cover - depuração
        return f"IntegrationSettings(base_url={self.base_url!r})"
