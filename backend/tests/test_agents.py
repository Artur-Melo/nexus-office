"""Testes do CRUD de agentes."""

from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.db.base import utc_now
from app.models.catalog import ModelCatalogEntry

PAYLOAD = {
    "name": "Helena",
    "role": "Pesquisadora",
    "description": "Levanta fontes e organiza referências.",
    "preferred_model": "ollama/qwen3",
    "status": "configuring",
}


def test_create_and_list(client: TestClient) -> None:
    response = client.post("/api/agents", json=PAYLOAD)
    assert response.status_code == 201
    body = response.json()
    assert body["name"] == "Helena"
    assert body["preferred_model"] == "ollama/qwen3"
    assert body["status"] == "configuring"

    listing = client.get("/api/agents")
    assert listing.status_code == 200
    assert len(listing.json()) == 1


def test_update_and_delete(client: TestClient) -> None:
    created = client.post("/api/agents", json=PAYLOAD).json()
    agent_id = created["id"]

    updated = client.patch(
        f"/api/agents/{agent_id}",
        json={"status": "active", "preferred_model": "9router/oc/deepseek-v4.1-flash-free"},
    )
    assert updated.status_code == 200
    assert updated.json()["status"] == "active"
    assert updated.json()["role"] == PAYLOAD["role"]

    assert client.delete(f"/api/agents/{agent_id}").status_code == 204
    assert client.get(f"/api/agents/{agent_id}").status_code == 404


def test_required_role_and_validation(client: TestClient) -> None:
    missing_role = client.post("/api/agents", json={"name": "Sem função"})
    assert missing_role.status_code == 422

    blank_role = client.post("/api/agents", json={"name": "X", "role": "   "})
    assert blank_role.status_code == 422

    invalid_status = client.post("/api/agents", json={"name": "Y", "role": "Analista", "status": "busy"})
    assert invalid_status.status_code == 422


def test_duplicate_name(client: TestClient) -> None:
    assert client.post("/api/agents", json=PAYLOAD).status_code == 201
    duplicate = client.post("/api/agents", json={**PAYLOAD, "name": "HELENA"})
    assert duplicate.status_code == 409


def test_filter_by_status(client: TestClient) -> None:
    client.post("/api/agents", json={**PAYLOAD, "name": "Ativo", "status": "active"})
    client.post("/api/agents", json={**PAYLOAD, "name": "Pausado", "status": "paused"})

    active = client.get("/api/agents", params={"status": "active"}).json()
    assert [agent["name"] for agent in active] == ["Ativo"]

    paused = client.get("/api/agents", params={"status": "paused"}).json()
    assert [agent["name"] for agent in paused] == ["Pausado"]


def test_model_is_validated_against_cached_catalog(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    with session_factory() as session:
        session.add(
            ModelCatalogEntry(
                model_id="arsenal",
                owned_by="combo",
                is_combo=True,
                fetched_at=utc_now(),
            )
        )
        session.commit()

    accepted = client.post(
        "/api/agents",
        json={**PAYLOAD, "name": "Com modelo", "preferred_model": "arsenal"},
    )
    assert accepted.status_code == 201

    rejected = client.post(
        "/api/agents",
        json={**PAYLOAD, "name": "Modelo inválido", "preferred_model": "nao/existe"},
    )
    assert rejected.status_code == 422
    assert rejected.json()["error"]["code"] == "validation_error"

    agent = accepted.json()
    rejected_update = client.patch(
        f"/api/agents/{agent['id']}", json={"preferred_model": "nao/existe"}
    )
    assert rejected_update.status_code == 422

    blank = client.patch(f"/api/agents/{agent['id']}", json={"preferred_model": ""})
    assert blank.status_code == 200


def test_model_is_not_validated_when_catalog_is_empty(client: TestClient) -> None:
    response = client.post(
        "/api/agents",
        json={**PAYLOAD, "name": "Sem catálogo", "preferred_model": "provedor/arbitrario"},
    )
    assert response.status_code == 201
