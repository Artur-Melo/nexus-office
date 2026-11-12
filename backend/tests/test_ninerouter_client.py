"""Testes do cliente HTTP do 9Router usando transporte simulado."""

from __future__ import annotations

import httpx
import pytest

from app.services.ninerouter import (
    NineRouterAuthError,
    NineRouterClient,
    NineRouterInvalidResponse,
    NineRouterTimeout,
    NineRouterUnavailable,
)

KEY = "chave-de-teste-nao-real"


def _client(handler) -> NineRouterClient:  # type: ignore[no-untyped-def]
    return NineRouterClient(
        "http://127.0.0.1:20128/v1",
        KEY,
        timeout_seconds=5,
        transport=httpx.MockTransport(handler),
    )


def test_list_models_sends_bearer_and_parses_catalog() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/v1/models"
        assert request.headers["Authorization"] == f"Bearer {KEY}"
        return httpx.Response(200, json={"object": "list", "data": [{"id": "arsenal"}]})

    models = _client(handler).list_models()

    assert models == [{"id": "arsenal"}]


def test_chat_completion_returns_resolved_model_and_usage() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/v1/chat/completions"
        payload = __import__("json").loads(request.content)
        assert payload["model"] == "arsenal"
        assert payload["messages"][0]["content"] == "Responda OK."
        return httpx.Response(
            200,
            json={
                "model": "deepseek-v4.1-flash-free",
                "choices": [{"message": {"content": "OK"}, "finish_reason": "stop"}],
                "usage": {"prompt_tokens": 10, "completion_tokens": 3, "total_tokens": 13},
            },
        )

    result = _client(handler).chat_completion("arsenal", "Responda OK.")

    assert result.model == "deepseek-v4.1-flash-free"
    assert result.content == "OK"
    assert result.total_tokens == 13


def test_missing_key_never_calls_the_service() -> None:
    calls = 0

    def handler(_request: httpx.Request) -> httpx.Response:  # pragma: no cover
        nonlocal calls
        calls += 1
        return httpx.Response(200, json={"data": []})

    client = NineRouterClient(
        "http://127.0.0.1:20128/v1",
        None,
        transport=httpx.MockTransport(handler),
    )

    with pytest.raises(Exception) as caught:
        client.list_models()

    assert getattr(caught.value, "code", None) == "ninerouter_not_configured"
    assert calls == 0


def test_connect_error_becomes_unavailable() -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("recusado")

    with pytest.raises(NineRouterUnavailable):
        _client(handler).list_models()


def test_read_timeout_becomes_timeout() -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        raise httpx.ReadTimeout("lento")

    with pytest.raises(NineRouterTimeout):
        _client(handler).list_models()


def test_unauthorized_becomes_auth_error() -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(401, json={"error": {"message": "invalid key"}})

    with pytest.raises(NineRouterAuthError) as caught:
        _client(handler).list_models()

    assert KEY not in str(caught.value)


def test_non_json_response_is_invalid() -> None:
    def handler(_request: httpx.Request) -> httpx.Response:
        return httpx.Response(200, text="<html>erro</html>")

    with pytest.raises(NineRouterInvalidResponse):
        _client(handler).list_models()


def test_api_key_provider_is_resolved_at_request_time() -> None:
    """A chave salva depois da construção do cliente deve valer na chamada."""
    stored: dict[str, str | None] = {"key": None}
    seen: list[str | None] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request.headers.get("Authorization"))
        return httpx.Response(200, json={"data": [{"id": "arsenal"}]})

    client = NineRouterClient(
        "http://127.0.0.1:20128/v1",
        timeout_seconds=5,
        transport=httpx.MockTransport(handler),
        api_key_provider=lambda: stored["key"],
    )

    with pytest.raises(Exception) as caught:
        client.list_models()
    assert getattr(caught.value, "code", None) == "ninerouter_not_configured"

    stored["key"] = "chave-nova"
    models = client.list_models()

    assert models == [{"id": "arsenal"}]
    # Sem chave a requisição nem chega ao serviço; com chave, leva o Bearer.
    assert seen == ["Bearer chave-nova"]


def test_base_url_provider_is_resolved_at_request_time() -> None:
    """Trocar a URL salva precisa valer na requisição seguinte."""
    urls: list[str] = []

    def handler(request: httpx.Request) -> httpx.Response:
        urls.append(str(request.url))
        return httpx.Response(200, json={"data": []})

    current = {"url": "http://127.0.0.1:20128/v1"}
    client = NineRouterClient(
        current["url"],
        "chave-de-teste-nao-real",
        timeout_seconds=5,
        transport=httpx.MockTransport(handler),
        base_url_provider=lambda: current["url"],
    )

    client.list_models()
    current["url"] = "http://127.0.0.1:30128/v1"
    client.list_models()

    assert urls == [
        "http://127.0.0.1:20128/v1/models",
        "http://127.0.0.1:30128/v1/models",
    ]
