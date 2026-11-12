"""Serviço de configuração e diagnóstico da conexão com o 9Router.

A chave nunca é devolvida pela API. O serviço apenas informa se ela existe e
qual foi a origem (Credential Manager, ambiente ou nenhuma).
"""

from __future__ import annotations

import logging
import time
from urllib.parse import urlparse, urlunparse

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.exceptions import ValidationError
from app.core.secrets import SecretStore, secret_store
from app.models.integration import SINGLETON_ID
from app.repositories.activity import ActivityRepository
from app.repositories.integrations import IntegrationSettingsRepository
from app.schemas.integration import (
    IntegrationConfigUpdate,
    IntegrationStatus,
    IntegrationTestResult,
)
from app.services.ninerouter import NineRouterClient, NineRouterError

logger = logging.getLogger(__name__)

LOOPBACK_HOSTS = {"127.0.0.1", "localhost", "::1"}


class IntegrationService:
    def __init__(
        self,
        db: Session,
        secrets: SecretStore | None = None,
        client: NineRouterClient | None = None,
    ) -> None:
        self.db = db
        self.settings = get_settings()
        self.secrets = secrets or secret_store
        self.config_repo = IntegrationSettingsRepository(db)
        self.activity = ActivityRepository(db)
        self._client = client

    # ------------------------------------------------------------------
    # Configuração
    # ------------------------------------------------------------------

    def base_url(self) -> str:
        stored = self.config_repo.get()
        if stored is not None:
            return stored.base_url
        return self.settings.ninerouter_base_url

    def allow_remote(self) -> bool:
        stored = self.config_repo.get()
        if stored is not None:
            return stored.allow_remote
        return self.settings.ninerouter_allow_remote

    def build_client(self) -> NineRouterClient:
        if self._client is not None:
            return self._client
        # URL e chave são resolvidas a cada requisição: salvar a configuração
        # passa a valer na chamada seguinte, sem reiniciar a API.
        return NineRouterClient(
            base_url=self.base_url(),
            timeout_seconds=self.settings.ninerouter_timeout_seconds,
            base_url_provider=self.base_url,
            api_key_provider=lambda: self.secrets.resolve().value,
        )

    def update_config(self, payload: IntegrationConfigUpdate) -> IntegrationStatus:
        base_url = self._normalize_base_url(payload.base_url, payload.allow_remote)

        if payload.clear_api_key:
            self.secrets.clear()
        elif payload.api_key:
            # Falha aqui interrompe antes de qualquer alteração no banco.
            self.secrets.save(payload.api_key)

        self.config_repo.save(base_url=base_url, allow_remote=payload.allow_remote)
        self.activity.add(
            kind="integration.updated",
            entity_type="integration",
            entity_id=SINGLETON_ID,
            message="Configuração do 9Router atualizada.",
        )
        self.db.commit()

        return self.status()

    # ------------------------------------------------------------------
    # Diagnóstico
    # ------------------------------------------------------------------

    def status(self) -> IntegrationStatus:
        resolved = self.secrets.resolve()
        status = IntegrationStatus(
            base_url=self.base_url(),
            allow_remote=self.allow_remote(),
            key_configured=resolved.configured,
            key_source=resolved.source,
            storage_backend=self.secrets.backend_label(),
            can_store_key=self.secrets.can_store(),
            connected=False,
        )

        if not resolved.configured:
            status.error_code = "ninerouter_not_configured"
            status.error_message = (
                "Nenhuma credencial do 9Router está configurada. "
                "Salve a chave no Nexus ou defina NINEROUTER_API_KEY no backend."
            )
            return status

        started = time.perf_counter()
        try:
            models = self.build_client().list_models()
        except NineRouterError as exc:
            status.error_code = exc.code
            status.error_message = exc.message
            status.latency_ms = int((time.perf_counter() - started) * 1000)
            return status

        status.connected = True
        status.model_count = len(models)
        status.latency_ms = int((time.perf_counter() - started) * 1000)
        return status

    def test(self) -> IntegrationTestResult:
        status = self.status()
        return IntegrationTestResult(
            ok=status.connected,
            latency_ms=status.latency_ms,
            model_count=status.model_count,
            error_code=status.error_code,
            error_message=status.error_message,
        )

    # ------------------------------------------------------------------
    # Validação
    # ------------------------------------------------------------------

    @staticmethod
    def _normalize_base_url(raw: str, allow_remote: bool) -> str:
        parsed = urlparse(raw.strip())
        if parsed.scheme not in {"http", "https"} or not parsed.hostname:
            raise ValidationError("Informe uma URL válida, começando por http:// ou https://.")
        if parsed.username or parsed.password:
            raise ValidationError("A URL do 9Router não deve conter credenciais embutidas.")
        if parsed.query or parsed.fragment:
            raise ValidationError("A URL do 9Router não deve conter query string ou fragmento.")

        host = (parsed.hostname or "").lower()
        if not allow_remote and host not in LOOPBACK_HOSTS:
            raise ValidationError(
                "Por segurança, o 9Router deve ser acessado por loopback "
                "(127.0.0.1, localhost ou ::1). Habilite o acesso remoto explicitamente."
            )

        path = parsed.path.rstrip("/")
        if path in ("", "/"):
            path = "/v1"
        normalized = urlunparse(
            (parsed.scheme, parsed.netloc, path, "", "", "")
        )
        return normalized.rstrip("/")
