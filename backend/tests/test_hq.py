"""Testes do painel HQ e da atividade real."""

from __future__ import annotations

from fastapi.testclient import TestClient

from app.api.deps import get_ninerouter_client
from app.services.ninerouter import ChatCompletion, NineRouterTimeout


class _FakeClient:
    def __init__(self, error: Exception | None = None) -> None:
        self.error = error

    def chat_completion(self, model: str, prompt: str) -> ChatCompletion:
        if self.error:
            raise self.error
        return ChatCompletion(
            model="deepseek-v4.1-flash-free",
            content="OK",
            prompt_tokens=10,
            completion_tokens=2,
            total_tokens=12,
        )


def test_empty_summary_has_no_invented_data(client: TestClient) -> None:
    response = client.get("/api/hq/summary")
    assert response.status_code == 200
    body = response.json()
    assert body["agents"] == {"total": 0, "active": 0, "paused": 0, "configuring": 0}
    assert body["projects"] == {"total": 0, "active": 0, "completed": 0}
    assert body["executions"] == {"total": 0, "succeeded": 0, "failed": 0, "timeout": 0}
    assert body["recent_activity"] == []
    assert body["recent_executions"] == []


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


def test_summary_counts_executions_and_lists_recent(client: TestClient) -> None:
    agent = client.post(
        "/api/agents",
        json={"name": "Helena", "role": "Pesquisadora", "preferred_model": "arsenal"},
    ).json()
    client.app.dependency_overrides[get_ninerouter_client] = lambda: _FakeClient()  # type: ignore[attr-defined]

    client.post("/api/executions", json={"agent_id": agent["id"], "prompt": "Um."})
    client.app.dependency_overrides[get_ninerouter_client] = lambda: _FakeClient(  # type: ignore[attr-defined]
        NineRouterTimeout("tempo esgotado")
    )
    client.post("/api/executions", json={"agent_id": agent["id"], "prompt": "Dois."})

    body = client.get("/api/hq/summary").json()
    assert body["executions"] == {"total": 2, "succeeded": 1, "failed": 0, "timeout": 1}
    assert len(body["recent_executions"]) == 2
    assert body["recent_executions"][0]["agent_name"] == "Helena"
    assert body["recent_executions"][1]["model_resolved"] == "deepseek-v4.1-flash-free"

    execution_kinds = [
        item["kind"] for item in body["recent_activity"] if item["entity_type"] == "execution"
    ]
    assert execution_kinds == ["execution.timeout", "execution.succeeded"]
