"""Testes do painel HQ e da atividade real."""

from __future__ import annotations

from fastapi.testclient import TestClient


def test_empty_summary_has_no_invented_data(client: TestClient) -> None:
    response = client.get("/api/hq/summary")
    assert response.status_code == 200
    body = response.json()
    assert body["agents"] == {"total": 0, "active": 0, "paused": 0, "configuring": 0}
    assert body["projects"] == {"total": 0, "active": 0, "completed": 0}
    assert body["recent_activity"] == []


def test_summary_counts_and_activity(client: TestClient) -> None:
    client.post("/api/projects", json={"name": "Projeto ativo", "status": "active"})
    client.post("/api/projects", json={"name": "Projeto concluído", "status": "completed"})
    client.post("/api/agents", json={"name": "Ana", "role": "Analista", "status": "active"})
    client.post("/api/agents", json={"name": "Beto", "role": "Designer", "status": "paused"})

    body = client.get("/api/hq/summary").json()
    assert body["projects"] == {"total": 2, "active": 1, "completed": 1}
    assert body["agents"] == {"total": 2, "active": 1, "paused": 1, "configuring": 0}

    activity = body["recent_activity"]
    assert len(activity) == 4
    assert activity[0]["kind"] == "agent.created"
    assert "Beto" in activity[0]["message"]


def test_activity_records_update_and_delete(client: TestClient) -> None:
    project = client.post("/api/projects", json={"name": "Temporário"}).json()
    client.patch(f"/api/projects/{project['id']}", json={"status": "active"})
    client.delete(f"/api/projects/{project['id']}")

    kinds = [item["kind"] for item in client.get("/api/hq/summary").json()["recent_activity"]]
    assert kinds == ["project.deleted", "project.updated", "project.created"]
