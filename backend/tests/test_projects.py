"""Testes do CRUD de projetos."""

from __future__ import annotations

from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.project import Project

PAYLOAD = {
    "name": "Migração do portal",
    "description": "Reestruturar o portal institucional.",
    "status": "planning",
}


def test_create_and_list(client: TestClient) -> None:
    response = client.post("/api/projects", json=PAYLOAD)
    assert response.status_code == 201
    body = response.json()
    assert body["id"] > 0
    assert body["name"] == PAYLOAD["name"]
    assert body["status"] == "planning"
    assert body["created_at"]
    assert body["updated_at"]

    listing = client.get("/api/projects")
    assert listing.status_code == 200
    assert [item["name"] for item in listing.json()] == [PAYLOAD["name"]]


def test_get_update_and_delete(client: TestClient) -> None:
    created = client.post("/api/projects", json=PAYLOAD).json()
    project_id = created["id"]

    detail = client.get(f"/api/projects/{project_id}")
    assert detail.status_code == 200
    assert detail.json()["description"] == PAYLOAD["description"]

    updated = client.patch(
        f"/api/projects/{project_id}",
        json={"name": "Portal 2026", "status": "active"},
    )
    assert updated.status_code == 200
    body = updated.json()
    assert body["name"] == "Portal 2026"
    assert body["status"] == "active"
    assert body["description"] == PAYLOAD["description"]

    deleted = client.delete(f"/api/projects/{project_id}")
    assert deleted.status_code == 204
    assert client.get(f"/api/projects/{project_id}").status_code == 404


def test_validation_errors(client: TestClient) -> None:
    empty_name = client.post("/api/projects", json={"name": "   "})
    assert empty_name.status_code == 422
    assert empty_name.json()["error"]["code"] == "validation_error"
    assert any(detail["field"] == "name" for detail in empty_name.json()["error"]["details"])

    invalid_status = client.post("/api/projects", json={"name": "X", "status": "todo"})
    assert invalid_status.status_code == 422

    created = client.post("/api/projects", json=PAYLOAD).json()
    empty_patch = client.patch(f"/api/projects/{created['id']}", json={})
    assert empty_patch.status_code == 422


def test_duplicate_name_is_case_insensitive(client: TestClient) -> None:
    assert client.post("/api/projects", json=PAYLOAD).status_code == 201
    duplicate = client.post("/api/projects", json={**PAYLOAD, "name": PAYLOAD["name"].upper()})
    assert duplicate.status_code == 409
    assert duplicate.json()["error"]["code"] == "conflict"


def test_filter_and_search(client: TestClient) -> None:
    client.post("/api/projects", json={"name": "Alpha", "status": "active"})
    client.post("/api/projects", json={"name": "Beta", "status": "completed"})
    client.post("/api/projects", json={"name": "Gama", "description": "pesquisa de mercado"})

    active = client.get("/api/projects", params={"status": "active"}).json()
    assert [item["name"] for item in active] == ["Alpha"]

    found = client.get("/api/projects", params={"q": "PESQUISA"}).json()
    assert [item["name"] for item in found] == ["Gama"]


def test_not_found_errors(client: TestClient) -> None:
    response = client.get("/api/projects/9999")
    assert response.status_code == 404
    assert response.json()["error"]["message"] == "Projeto não encontrado."
    assert client.delete("/api/projects/9999").status_code == 404


def test_data_persists_in_database(client: TestClient, db_session: Session) -> None:
    created = client.post("/api/projects", json=PAYLOAD).json()
    total = db_session.scalar(select(func.count(Project.id)))
    assert total == 1
    stored = db_session.get(Project, created["id"])
    assert stored is not None
    assert stored.name == PAYLOAD["name"]
