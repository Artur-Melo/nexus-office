"""Tradução de exceções em respostas HTTP padronizadas.

Formato único: {"error": {"code", "message"}} — detalhes internos nunca são
expostos em erros 500.
"""

from __future__ import annotations

import logging
from typing import Any

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from sqlalchemy.exc import IntegrityError
from starlette.exceptions import HTTPException as StarletteHTTPException

from app.core.exceptions import DomainError

logger = logging.getLogger(__name__)


def _body(code: str, message: str, details: Any | None = None) -> dict[str, Any]:
    error: dict[str, Any] = {"code": code, "message": message}
    if details is not None:
        error["details"] = details
    return {"error": error}


def register_exception_handlers(app: FastAPI) -> None:
    @app.exception_handler(DomainError)
    async def _domain_error(_request: Request, exc: DomainError) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content=_body(exc.code, exc.message),
        )

    @app.exception_handler(RequestValidationError)
    async def _validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
        details = []
        for item in exc.errors():
            location = [str(part) for part in item.get("loc", []) if part not in ("body", "query", "path")]
            details.append(
                {
                    "field": ".".join(location) or "corpo",
                    "message": item.get("msg", "Valor inválido."),
                }
            )
        return JSONResponse(
            status_code=422,
            content=_body("validation_error", "Dados inválidos.", details),
        )

    @app.exception_handler(IntegrityError)
    async def _integrity_error(_request: Request, _exc: IntegrityError) -> JSONResponse:
        return JSONResponse(
            status_code=409,
            content=_body("conflict", "A operação viola uma restrição de unicidade."),
        )

    @app.exception_handler(StarletteHTTPException)
    async def _http_error(_request: Request, exc: StarletteHTTPException) -> JSONResponse:
        message = exc.detail if isinstance(exc.detail, str) else "Requisição inválida."
        return JSONResponse(status_code=exc.status_code, content=_body(f"http_{exc.status_code}", message))

    @app.exception_handler(Exception)
    async def _unhandled_error(_request: Request, exc: Exception) -> JSONResponse:
        logger.exception("Erro não tratado", exc_info=exc)
        return JSONResponse(
            status_code=500,
            content=_body("internal_error", "Erro interno. Consulte os logs do servidor."),
        )
