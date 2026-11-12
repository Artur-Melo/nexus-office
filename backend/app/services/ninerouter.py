"""Cliente HTTP centralizado do 9Router.

Regras:
- Somente o backend fala com o 9Router.
- A chave viaja no header `Authorization`, nunca em logs ou respostas.
- O Nexus não implementa roteamento nem fallback: apenas envia o modelo
  solicitado e registra o modelo que o 9Router devolveu.
"""

from __future__ import annotations

import logging
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any

import httpx

from app.core.exceptions import DomainError

logger = logging.getLogger(__name__)

STATUS_LIST_TIMEOUT_SECONDS = 15.0


class NineRouterError(DomainError):
    """Erro normalizado de comunicação com o 9Router."""

    status_code = 502
    code = "ninerouter_error"


class NineRouterNotConfigured(NineRouterError):
    status_code = 503
    code = "ninerouter_not_configured"


class NineRouterUnavailable(NineRouterError):
    status_code = 503
    code = "ninerouter_unavailable"


class NineRouterTimeout(NineRouterError):
    status_code = 504
    code = "ninerouter_timeout"


class NineRouterAuthError(NineRouterError):
    status_code = 502
    code = "ninerouter_auth_failed"


class NineRouterRejected(NineRouterError):
    status_code = 422
    code = "ninerouter_rejected"


class NineRouterInvalidResponse(NineRouterError):
    status_code = 502
    code = "ninerouter_invalid_response"


@dataclass(frozen=True)
class ChatCompletion:
    model: str | None
    content: str
    prompt_tokens: int | None
    completion_tokens: int | None
    total_tokens: int | None


def _as_int(value: Any) -> int | None:
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, float):
        return int(value)
    if isinstance(value, str) and value.strip().isdigit():
        return int(value.strip())
    return None


class NineRouterClient:
    """Cliente HTTP do 9Router.

    A URL e a chave podem ser informadas de forma estática (testes) ou por
    *providers*, que são consultados a cada requisição. Isso garante que uma
    chave salva depois da construção do cliente seja usada na chamada
    seguinte, sem reiniciar a API.
    """

    def __init__(
        self,
        base_url: str,
        api_key: str | None = None,
        timeout_seconds: float = 120.0,
        transport: httpx.BaseTransport | None = None,
        *,
        base_url_provider: Callable[[], str] | None = None,
        api_key_provider: Callable[[], str | None] | None = None,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.timeout_seconds = timeout_seconds
        self.transport = transport
        self._base_url_provider = base_url_provider
        self._api_key_provider = api_key_provider

    def current_base_url(self) -> str:
        if self._base_url_provider is None:
            return self.base_url
        resolved = self._base_url_provider().rstrip("/")
        return resolved or self.base_url

    def current_api_key(self) -> str | None:
        if self._api_key_provider is None:
            return self.api_key
        return self._api_key_provider()

    def _headers(self) -> dict[str, str]:
        headers = {"Accept": "application/json"}
        api_key = self.current_api_key()
        if api_key:
            headers["Authorization"] = f"Bearer {api_key}"
        return headers

    def _request(
        self,
        method: str,
        path: str,
        *,
        json: dict[str, Any] | None = None,
        timeout_seconds: float | None = None,
    ) -> dict[str, Any]:
        if not self.current_api_key():
            raise NineRouterNotConfigured(
                "Nenhuma credencial do 9Router está configurada. "
                "Salve a chave no Nexus ou defina NINEROUTER_API_KEY no backend."
            )

        timeout = timeout_seconds or self.timeout_seconds
        try:
            with httpx.Client(
                timeout=httpx.Timeout(timeout, connect=min(5.0, timeout)),
                transport=self.transport,
            ) as client:
                response = client.request(
                    method,
                    f"{self.current_base_url()}{path}",
                    headers=self._headers(),
                    json=json,
                )
        except httpx.TimeoutException as exc:
            raise NineRouterTimeout("O 9Router não respondeu dentro do tempo limite.") from exc
        except httpx.ConnectError as exc:
            raise NineRouterUnavailable(
                "Não foi possível conectar ao 9Router. Verifique se o serviço está em execução."
            ) from exc
        except httpx.HTTPError as exc:
            raise NineRouterUnavailable("Falha de comunicação com o 9Router.") from exc

        if response.status_code in (401, 403):
            raise NineRouterAuthError(
                f"O 9Router recusou a credencial configurada (HTTP {response.status_code})."
            )
        if response.status_code >= 500:
            raise NineRouterError(f"O 9Router retornou um erro interno (HTTP {response.status_code}).")
        if response.status_code >= 400:
            raise NineRouterRejected(
                f"O 9Router recusou a requisição (HTTP {response.status_code})."
            )

        try:
            body = response.json()
        except ValueError as exc:
            raise NineRouterInvalidResponse("O 9Router retornou uma resposta que não é JSON.") from exc
        if not isinstance(body, dict):
            raise NineRouterInvalidResponse("O 9Router retornou uma resposta em formato inesperado.")
        return body

    def list_models(self, timeout_seconds: float | None = None) -> list[dict[str, Any]]:
        body = self._request(
            "GET",
            "/models",
            timeout_seconds=timeout_seconds or min(STATUS_LIST_TIMEOUT_SECONDS, self.timeout_seconds),
        )
        data = body.get("data")
        if not isinstance(data, list):
            raise NineRouterInvalidResponse("O catálogo do 9Router não retornou uma lista de modelos.")
        return [item for item in data if isinstance(item, dict)]

    def chat_completion(self, model: str, prompt: str) -> ChatCompletion:
        payload = {
            "model": model,
            "messages": [{"role": "user", "content": prompt}],
            "stream": False,
        }
        body = self._request("POST", "/chat/completions", json=payload)

        choices = body.get("choices")
        if not isinstance(choices, list) or not choices or not isinstance(choices[0], dict):
            raise NineRouterInvalidResponse("O 9Router não retornou uma resposta de conclusão.")

        message = choices[0].get("message")
        content = message.get("content") if isinstance(message, dict) else None
        if content is None:
            raise NineRouterInvalidResponse("O 9Router retornou uma resposta sem conteúdo.")
        if not isinstance(content, str):
            content = str(content)

        usage = body.get("usage")
        usage = usage if isinstance(usage, dict) else {}
        resolved_model = body.get("model")
        return ChatCompletion(
            model=resolved_model if isinstance(resolved_model, str) and resolved_model else None,
            content=content,
            prompt_tokens=_as_int(usage.get("prompt_tokens")),
            completion_tokens=_as_int(usage.get("completion_tokens")),
            total_tokens=_as_int(usage.get("total_tokens")),
        )
