"""Armazenamento seguro da credencial do 9Router.

Decisão: a chave fica no Windows Credential Manager (backend `WinVaultKeyring`
do `keyring`). O SQLite nunca guarda segredos e o frontend nunca recebe a
chave - nem parcialmente.

Fallback explícito: `NINEROUTER_API_KEY` no ambiente/.env, útil quando o
Credential Manager não estiver disponível. Nesse caso o status informa a
origem da chave sem revelar o valor.
"""

from __future__ import annotations

import logging
import os
from dataclasses import dataclass
from typing import Literal

import keyring

from app.core.config import get_settings
from app.core.exceptions import DomainError

logger = logging.getLogger(__name__)

KEYRING_SERVICE = "nexus-office"
KEYRING_ACCOUNT = "9router"
ENV_VAR = "NINEROUTER_API_KEY"

KeySource = Literal["credential_manager", "environment", "none"]

_BACKEND_LABELS = {
    "WinVaultKeyring": "Windows Credential Manager",
    "WindowsCredentialManager": "Windows Credential Manager",
    "Keyring": "Backend indisponível",
    "ChainKeyring": "Cadeia de backends do sistema",
}


class SecretStorageError(DomainError):
    """Falha ao gravar/remover a chave em armazenamento seguro."""

    status_code = 503
    code = "secret_storage_unavailable"


@dataclass(frozen=True)
class ResolvedSecret:
    value: str | None
    source: KeySource

    @property
    def configured(self) -> bool:
        return bool(self.value)


class SecretStore:
    """Leitura e gravação da chave, com fallback somente para leitura."""

    def __init__(self, enabled: bool | None = None) -> None:
        self.enabled = get_settings().keyring_enabled if enabled is None else enabled

    def _read_keyring(self) -> str | None:
        if not self.enabled:
            return None
        try:
            value = keyring.get_password(KEYRING_SERVICE, KEYRING_ACCOUNT)
        except Exception:  # pragma: no cover - falha de infraestrutura do SO
            logger.warning("Não foi possível ler a credencial do 9Router no Credential Manager.")
            return None
        return value.strip() if value and value.strip() else None

    def resolve(self) -> ResolvedSecret:
        stored = self._read_keyring()
        if stored:
            return ResolvedSecret(stored, "credential_manager")
        env_value = os.getenv(ENV_VAR, "").strip()
        if env_value:
            return ResolvedSecret(env_value, "environment")
        return ResolvedSecret(None, "none")

    def has_api_key(self) -> bool:
        return self.resolve().configured

    def backend_label(self) -> str:
        if not self.enabled:
            return "Desativado (NEXUS_KEYRING_ENABLED=false)"
        try:
            backend_name = type(keyring.get_keyring()).__name__
        except Exception:
            return "Indisponível"
        return _BACKEND_LABELS.get(backend_name, backend_name)

    def can_store(self) -> bool:
        if not self.enabled:
            return False
        try:
            backend = keyring.get_keyring()
        except Exception:
            return False
        # O backend `fail` tem prioridade <= 0 e recusa qualquer gravação.
        return getattr(backend, "priority", 0) > 0

    def save(self, api_key: str) -> None:
        key = api_key.strip()
        if not key:
            raise SecretStorageError("Informe uma chave de API válida.")
        if not self.can_store():
            raise SecretStorageError(
                "Armazenamento seguro indisponível neste sistema. "
                "Use a variável NINEROUTER_API_KEY no backend ou habilite o keyring."
            )
        try:
            keyring.set_password(KEYRING_SERVICE, KEYRING_ACCOUNT, key)
        except Exception as exc:  # pragma: no cover - falha de infraestrutura do SO
            logger.warning("Não foi possível gravar a credencial do 9Router no Credential Manager.")
            raise SecretStorageError(
                "Não foi possível gravar a chave no Windows Credential Manager."
            ) from exc

    def clear(self) -> None:
        if not self.enabled:
            return
        try:
            keyring.delete_password(KEYRING_SERVICE, KEYRING_ACCOUNT)
        except Exception:
            # Ausência da credencial não é erro para quem pediu removê-la.
            pass


secret_store = SecretStore()
