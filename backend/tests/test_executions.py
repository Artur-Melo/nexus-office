"""Testes da execução síncrona de tarefas."""

from __future__ import annotations

from typing import Callable

from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session, sessionmaker

from app.api.deps import get_ninerouter_client
from app.models.enums import ExecutionStatus
from app.models.execution import Execution
from app.services.ninerouter import (
    ChatCompletion,
    NineRouterError,
    NineRouterTimeout,
)

RESULT = ChatCompletion(
    model="deepseek-v4.1-flash-free",
    content="OK",
    prompt_tokens=960,
    completion_tokens=3,
    total_tokens=963,
)


class FakeChatClient:
    def __init__(
        self,
        result: ChatCompletion | None = RESULT,
        error: Exception | None = None,
        on_call: Callable[[], None] | None = None,
    ) -> None:
        self.result = result
        self.error = error
        self.on_call = on_call
        self.requested_model: str | None = None
        self.requested_prompt: str | None = None
        self.calls = 0

    def chat_completion(self, model: str, prompt: str) -> ChatCompletion:
        self.calls += 1
        self.requested_model = model
        self.requested_prompt = prompt
        if self.on_call:
            self.on_call()
        if self.error:
            raise self.error
        assert self.result is not None
        return self.result


def _override(client: TestClient, fake: FakeChatClient) -> None:
    client.app.dependency_overrides[get_ninerouter_client] = lambda: fake  # type: ignore[attr-defined]


def _create_agent(client: TestClient, name: str = "Helena", model: str = "") -> dict:
    response = client.post(
        "/api/agents",
        json={
            "name": name,
            "role": "Pesquisadora",
            "description": "",
            "preferred_model": model,
            "status": "active",
        },
    )
    assert response.status_code == 201
    return response.json()


def test_successful_execution_records_requested_and_resolved_models(client: TestClient) -> None:
    agent = _create_agent(client)
    fake = FakeChatClient()
    _override(client, fake)

    response = client.post(
        "/api/executions",
        json={
            "agent_id": agent["id"],
            "prompt": "Responda apenas OK.",
            "model": "arsenal",
        },
    )

    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "succeeded"
    assert body["model_requested"] == "arsenal"
    assert body["model_resolved"] == "deepseek-v4.1-flash-free"
    assert body["response_text"] == "OK"
    assert body["total_tokens"] == 963
    assert body["latency_ms"] is not None
    assert body["finished_at"] is not None
    assert body["agent_name"] == "Helena"
    assert fake.requested_model == "arsenal"
    assert fake.requested_prompt == "Responda apenas OK."


def test_agent_preferred_model_is_used_when_model_is_omitted(client: TestClient) -> None:
    agent = _create_agent(client, model="arsenal")
    fake = FakeChatClient()
    _override(client, fake)

    response = client.post(
        "/api/executions",
        json={"agent_id": agent["id"], "prompt": "Teste."},
    )

    assert response.status_code == 201
    assert fake.requested_model == "arsenal"


def test_missing_model_requires_explicit_choice(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    agent = _create_agent(client, model="")
    fake = FakeChatClient()
    _override(client, fake)

    response = client.post(
        "/api/executions",
        json={"agent_id": agent["id"], "prompt": "Teste."},
    )

    assert response.status_code == 422
    assert response.json()["error"]["code"] == "validation_error"
    assert fake.calls == 0
    with session_factory() as session:
        assert session.scalars(select(Execution)).first() is None


def test_running_state_is_persisted_before_the_external_call(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    agent = _create_agent(client)
    observed: dict[str, str] = {}

    def inspect() -> None:
        with session_factory() as session:
            execution = session.scalars(
                select(Execution).order_by(Execution.id.desc())
            ).first()
            assert execution is not None
            observed["status"] = execution.status.value

    fake = FakeChatClient(on_call=inspect)
    _override(client, fake)

    response = client.post(
        "/api/executions",
        json={"agent_id": agent["id"], "prompt": "Teste.", "model": "arsenal"},
    )

    assert response.status_code == 201
    assert observed["status"] == "running"
    assert response.json()["status"] == "succeeded"


def test_provider_failure_is_persisted_and_sanitized(
    client: TestClient,
    session_factory: sessionmaker[Session],
) -> None:
    agent = _create_agent(client)
    fake = FakeChatClient(error=NineRouterError("O 9Router retornou um erro interno (HTTP 500)."))
    _override(client, fake)

    response = client.post(
        "/api/executions",
        json={"agent_id": agent["id"], "prompt": "Teste.", "model": "arsenal"},
    )

    assert response.status_code == 201
    body = response.json()
    assert body["status"] == "failed"
    assert body["error_code"] == "ninerouter_error"
    assert "HTTP 500" in body["error_message"]
    assert body["response_text"] is None

    with session_factory() as session:
        stored = session.get(Execution, body["id"])
        assert stored is not None
        assert stored.status is ExecutionStatus.FAILED


def test_timeout_is_persisted_with_specific_status(client: TestClient) -> None:
    agent = _create_agent(client)
    fake = FakeChatClient(error=NineRouterTimeout("O 9Router não respondeu dentro do tempo limite."))
    _override(client, fake)

    response = client.post(
        "/api/executions",
        json={"agent_id": agent["id"], "prompt": "Teste.", "model": "arsenal"},
    )

    assert response.status_code == 201
    assert response.json()["status"] == "timeout"
    assert response.json()["error_code"] == "ninerouter_timeout"


def test_unknown_agent_and_project_are_rejected(client: TestClient) -> None:
    fake = FakeChatClient()
    _override(client, fake)

    missing_agent = client.post(
        "/api/executions",
        json={"agent_id": 999, "prompt": "Teste.", "model": "arsenal"},
    )
    assert missing_agent.status_code == 404

    agent = _create_agent(client)
    missing_project = client.post(
        "/api/executions",
        json={
            "agent_id": agent["id"],
            "project_id": 999,
            "prompt": "Teste.",
            "model": "arsenal",
        },
    )
    assert missing_project.status_code == 404
    assert fake.calls == 0


def test_project_snapshot_is_stored(client: TestClient) -> None:
    agent = _create_agent(client)
    project = client.post(
        "/api/projects",
        json={"name": "Portal 2026", "description": "", "status": "active"},
    ).json()
    _override(client, FakeChatClient())

    response = client.post(
        "/api/executions",
        json={
            "agent_id": agent["id"],
            "project_id": project["id"],
            "prompt": "Teste.",
            "model": "arsenal",
        },
    )

    assert response.status_code == 201
    assert response.json()["project_id"] == project["id"]
    assert response.json()["project_name"] == "Portal 2026"


def test_history_and_detail(client: TestClient) -> None:
    agent = _create_agent(client)
    _override(client, FakeChatClient())
    first = client.post(
        "/api/executions",
        json={"agent_id": agent["id"], "prompt": "Primeira.", "model": "arsenal"},
    ).json()
    client.post(
        "/api/executions",
        json={"agent_id": agent["id"], "prompt": "Segunda.", "model": "arsenal"},
    )

    listing = client.get("/api/executions")
    assert listing.status_code == 200
    assert len(listing.json()) == 2

    detail = client.get(f"/api/executions/{first['id']}")
    assert detail.status_code == 200
    assert detail.json()["prompt"] == "Primeira."

    assert client.get("/api/executions/999").status_code == 404
