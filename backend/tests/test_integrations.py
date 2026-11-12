"""Testes da integração configurada com o 9Router (sem rede real)."""

from __future__ import annotations

from dataclasses import dataclass

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.api.deps import get_ninerouter_client
from app.core.secrets import ResolvedSecret
from app.schemas.integration import IntegrationConfigUpdate
from app.services.ninerouter import (
    NineRouterAuthError,
    NineRouterClient,
    NineRouterError,
    NineRouterTimeout,
    NineRouterUnavailable,
)

SECRET_VALUE = "chave-super-secreta-que-nao-deve-vazar"


@dataclass
class FakeSecrets:
    value: str | None = SECRET_VALUE
    source: str = "credential_manager"
    supports_storage: bool = True
    saved: str | None = None
    cleared: bool = False

    def resolve(self) -> ResolvedSecret:
        return ResolvedSecret(self.value, self.source)  # type: ignore[arg-type]

    def backend_label(self) -> str:
        return "Windows Credential Manager (teste)"

    def can_store(self) -> bool:
        return self.supports_storage

    def save(self, api_key: str) -> None:
        self.saved = api_key
        self.value = api_key
        self.source = "credential_manager"

    def clear(self) -> None:
        self.cleared = True
        self.value = None
        self.source = "none"


class FakeClient:
    def __init__(self, models: list[dict] | None = None, error: Exception | None = None) -> None:
        self.models = models if models is not None else [{"id": "arsenal"}]
        self.error = error
        self.calls = 0

    def list_models(self, timeout_seconds: float | None = None) -> list[dict]:
        self.calls += 1
        if self.error:
            raise self.error
        return self.models

    def chat_completion(self, model: str, prompt: str):  # pragma: no cover - não usado aqui
        raise NotImplementedError


@pytest.fixture()
def fake_secrets(monkeypatch: pytest.MonkeyPatch) -> FakeSecrets:
    from app.services import integrations

    secrets = FakeSecrets()
    monkeypatch.setattr(integrations, "secret_store", secrets)
    return secrets


def _override_client(client: TestClient, fake: FakeClient) -> None:
    client.app.dependency_overrides[get_ninerouter_client] = lambda: fake  # type: ignore[attr-defined]


def test_status_without_key_reports_not_configured(client: TestClient, fake_secrets: FakeSecrets) -> None:
    fake_secrets.value = None
    fake_secrets.source = "none"
    fake = FakeClient()
    _override_client(client, fake)

    response = client.get("/api/integrations/9router/status")

    assert response.status_code == 200
    body = response.json()
    assert body["connected"] is False
    assert body["key_configured"] is False
    assert body["error_code"] == "ninerouter_not_configured"
    assert fake.calls == 0
    assert SECRET_VALUE not in response.text


def test_status_connected_reports_catalog_count(
    client: TestClient, fake_secrets: FakeSecrets
) -> None:
    fake = FakeClient(models=[{"id": "arsenal"}, {"id": "gemini/pro"}])
    _override_client(client, fake)

    response = client.get("/api/integrations/9router/status")

    assert response.status_code == 200
    body = response.json()
    assert body["connected"] is True
    assert body["key_configured"] is True
    assert body["key_source"] == "credential_manager"
    assert body["model_count"] == 2
    assert body["latency_ms"] is not None
    assert SECRET_VALUE not in response.text


@pytest.mark.parametrize(
    ("error", "expected_code"),
    [
        (NineRouterUnavailable("fora do ar"), "ninerouter_unavailable"),
        (NineRouterTimeout("demorou"), "ninerouter_timeout"),
        (NineRouterAuthError("sem chave"), "ninerouter_auth_failed"),
    ],
)
def test_status_translates_client_errors(
    client: TestClient,
    fake_secrets: FakeSecrets,
    error: Exception,
    expected_code: str,
) -> None:
    _override_client(client, FakeClient(error=error))

    response = client.get("/api/integrations/9router/status")

    assert response.status_code == 200
    body = response.json()
    assert body["connected"] is False
    assert body["error_code"] == expected_code
    assert body["error_message"]
    assert SECRET_VALUE not in response.text


def test_test_endpoint_reports_failure_without_secret(
    client: TestClient, fake_secrets: FakeSecrets
) -> None:
    fake = FakeClient(error=NineRouterUnavailable("indisponível"))
    _override_client(client, fake)

    response = client.post("/api/integrations/9router/test")

    assert response.status_code == 200
    body = response.json()
    assert body["ok"] is False
    assert body["error_code"] == "ninerouter_unavailable"
    assert SECRET_VALUE not in response.text
    assert fake.calls == 1


def test_config_update_persists_url_and_saves_key_without_echo(
    client: TestClient, fake_secrets: FakeSecrets
) -> None:
    _override_client(client, FakeClient())

    response = client.put(
        "/api/integrations/9router/config",
        json={
            "base_url": "http://127.0.0.1:20128",
            "allow_remote": False,
            "api_key": "nova-chave-local",
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["base_url"] == "http://127.0.0.1:20128/v1"
    assert body["key_configured"] is True
    assert fake_secrets.saved == "nova-chave-local"
    assert "nova-chave-local" not in response.text

    status = client.get("/api/integrations/9router/status")
    assert status.json()["base_url"] == "http://127.0.0.1:20128/v1"


def test_config_rejects_remote_host_without_explicit_permission(
    client: TestClient, fake_secrets: FakeSecrets
) -> None:
    _override_client(client, FakeClient())

    response = client.put(
        "/api/integrations/9router/config",
        json={"base_url": "http://192.168.0.10:20128/v1", "allow_remote": False},
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"


def test_config_accepts_remote_when_allowed(
    client: TestClient, fake_secrets: FakeSecrets
) -> None:
    _override_client(client, FakeClient())

    response = client.put(
        "/api/integrations/9router/config",
        json={"base_url": "http://192.168.0.10:20128/v1", "allow_remote": True},
    )

    assert response.status_code == 200
    assert response.json()["allow_remote"] is True


def test_clear_key_removes_credential(client: TestClient, fake_secrets: FakeSecrets) -> None:
    _override_client(client, FakeClient())

    response = client.put(
        "/api/integrations/9router/config",
        json={"base_url": "http://127.0.0.1:20128/v1", "clear_api_key": True},
    )

    assert response.status_code == 200
    assert fake_secrets.cleared is True
    assert response.json()["error_code"] == "ninerouter_not_configured"


def test_saved_key_is_used_by_the_next_call(
    db_session: Session,
    fake_secrets: FakeSecrets,
) -> None:
    """Salvar a chave deve valer na chamada seguinte, sem reiniciar a API.

    Regressão: o cliente era construído com a credencial do momento da criação,
    portanto uma chave salva depois não era usada na requisição seguinte.
    """
    import httpx

    from app.services.integrations import IntegrationService

    fake_secrets.value = None
    fake_secrets.source = "none"
    seen_headers: list[str | None] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen_headers.append(request.headers.get("Authorization"))
        return httpx.Response(200, json={"data": [{"id": "arsenal"}]})

    service = IntegrationService(db_session, secrets=fake_secrets)
    client = NineRouterClient(
        service.base_url(),
        timeout_seconds=5,
        transport=httpx.MockTransport(handler),
        base_url_provider=service.base_url,
        api_key_provider=lambda: service.secrets.resolve().value,
    )

    # Antes de salvar a chave, a chamada é recusada sem tocar no serviço.
    with pytest.raises(NineRouterError) as caught:
        client.list_models()
    assert caught.value.code == "ninerouter_not_configured"
    assert seen_headers == []

    service.update_config(
        IntegrationConfigUpdate(
            base_url="http://127.0.0.1:20128/v1",
            allow_remote=False,
            api_key="chave-nova-local",
        )
    )

    models = client.list_models()

    assert models == [{"id": "arsenal"}]
    assert seen_headers == ["Bearer chave-nova-local"]
    assert fake_secrets.saved == "chave-nova-local"


def test_status_reports_connected_after_saving_key(
    client: TestClient, fake_secrets: FakeSecrets
) -> None:
    """Salvar a chave deve devolver o status já com a conexão verificada."""
    fake_secrets.value = None
    fake_secrets.source = "none"
    fake = FakeClient()
    _override_client(client, fake)

    response = client.put(
        "/api/integrations/9router/config",
        json={
            "base_url": "http://127.0.0.1:20128/v1",
            "allow_remote": False,
            "api_key": "chave-nova-local",
        },
    )

    assert response.status_code == 200
    body = response.json()
    assert body["key_configured"] is True
    assert body["error_code"] is None
    assert body["connected"] is True
    assert body["model_count"] == 1
