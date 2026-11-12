"""Testes do catálogo de modelos, cache e normalização."""

from __future__ import annotations

from datetime import timedelta

from fastapi.testclient import TestClient
from sqlalchemy import update
from sqlalchemy.orm import Session, sessionmaker

from app.api.deps import get_ninerouter_client
from app.db.base import utc_now
from app.models.catalog import ModelCatalogEntry
from app.services.ninerouter import NineRouterUnavailable

CATALOG = [
    {
        "id": "arsenal",
        "object": "model",
        "owned_by": "combo",
        "context_length": 128000,
        "max_completion_tokens": 64000,
        "capabilities": {"tools": True, "reasoning": True, "contextWindow": 128000},
    },
    {
        "id": "gemini/gemini-3.6-flash",
        "object": "model",
        "owned_by": "gemini",
        "context_length": 32000,
        "capabilities": {"vision": True},
    },
    {
        "id": "sem-metadados",
        "object": "model",
        "owned_by": "custom",
    },
]


class FakeClient:
    def __init__(self, models: list[dict] | None = None) -> None:
        self.models = CATALOG if models is None else models
        self.error: Exception | None = None
        self.calls = 0

    def list_models(self, timeout_seconds: float | None = None) -> list[dict]:
        self.calls += 1
        if self.error:
            raise self.error
        return self.models


def _override(client: TestClient, fake: FakeClient) -> None:
    client.app.dependency_overrides[get_ninerouter_client] = lambda: fake  # type: ignore[attr-defined]


def test_catalog_is_normalized_and_combos_are_identified(client: TestClient) -> None:
    fake = FakeClient()
    _override(client, fake)

    response = client.get("/api/models")

    assert response.status_code == 200
    body = response.json()
    assert body["total"] == 3
    assert body["stale"] is False
    by_id = {model["id"]: model for model in body["models"]}
    assert by_id["arsenal"]["is_combo"] is True
    assert by_id["arsenal"]["owned_by"] == "combo"
    assert by_id["arsenal"]["capabilities"]["tools"] is True
    assert by_id["gemini/gemini-3.6-flash"]["is_combo"] is False
    assert by_id["sem-metadados"]["context_length"] is None
    assert fake.calls == 1


def test_second_read_uses_cache_within_ttl(client: TestClient) -> None:
    fake = FakeClient()
    _override(client, fake)

    first = client.get("/api/models").json()
    second = client.get("/api/models").json()

    assert fake.calls == 1
    assert second["total"] == first["total"]
    assert second["stale"] is False


def test_refresh_forces_a_new_upstream_read(client: TestClient) -> None:
    fake = FakeClient()
    _override(client, fake)

    client.get("/api/models")
    assert fake.calls == 1

    refreshed = client.post("/api/models/refresh")

    assert refreshed.status_code == 200
    assert fake.calls == 2


def test_empty_catalog_is_valid(client: TestClient) -> None:
    fake = FakeClient(models=[])
    _override(client, fake)

    response = client.post("/api/models/refresh")

    assert response.status_code == 200
    assert response.json()["total"] == 0
    assert response.json()["models"] == []


def test_search_and_provider_filter(client: TestClient) -> None:
    _override(client, FakeClient())
    client.get("/api/models")

    by_search = client.get("/api/models", params={"q": "gemini"}).json()
    by_provider = client.get("/api/models", params={"provider": "combo"}).json()

    assert [model["id"] for model in by_search["models"]] == ["gemini/gemini-3.6-flash"]
    assert [model["id"] for model in by_provider["models"]] == ["arsenal"]


def test_stale_cache_is_returned_when_service_fails(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    fake = FakeClient()
    _override(client, fake)
    client.get("/api/models")

    fake.error = NineRouterUnavailable("fora do ar")
    with session_factory() as session:
        session.execute(
            update(ModelCatalogEntry).values(
                fetched_at=utc_now() - timedelta(seconds=600)
            )
        )
        session.commit()

    response = client.get("/api/models")

    assert response.status_code == 200
    body = response.json()
    assert body["stale"] is True
    assert body["error_message"]
    assert body["total"] == 3


def test_failure_without_cache_is_reported(client: TestClient) -> None:
    fake = FakeClient(models=[])
    fake.error = NineRouterUnavailable("fora do ar")
    _override(client, fake)

    response = client.get("/api/models")

    assert response.status_code == 503
    assert response.json()["error"]["code"] == "ninerouter_unavailable"
