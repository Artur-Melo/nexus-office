"""Contratos Pydantic da integração com o 9Router.

Nenhum destes modelos inclui a chave de API. O status informa apenas se ela
existe e de onde foi lida.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator

KeySource = Literal["credential_manager", "environment", "none"]


class IntegrationStatus(BaseModel):
    base_url: str
    allow_remote: bool
    key_configured: bool
    key_source: KeySource
    storage_backend: str
    can_store_key: bool
    connected: bool
    latency_ms: int | None = None
    model_count: int | None = None
    error_code: str | None = None
    error_message: str | None = None


class IntegrationTestResult(BaseModel):
    ok: bool
    latency_ms: int | None = None
    model_count: int | None = None
    error_code: str | None = None
    error_message: str | None = None


class IntegrationConfigUpdate(BaseModel):
    base_url: str = Field(min_length=1, max_length=300, examples=["http://127.0.0.1:20128/v1"])
    allow_remote: bool = False
    api_key: str | None = Field(default=None, max_length=500)
    clear_api_key: bool = False

    @field_validator("base_url")
    @classmethod
    def _strip_base_url(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Informe o endereço do 9Router.")
        return cleaned

    @field_validator("api_key")
    @classmethod
    def _strip_api_key(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None
