"""Endpoint de saúde.

Regra desta fase: não simular dependências. Banco, provedores e orquestrador
são reportados como "not_configured" até existirem de verdade.
"""

from typing import Literal

from fastapi import APIRouter
from pydantic import BaseModel

from app.core.config import get_settings

router = APIRouter()


class HealthResponse(BaseModel):
    status: Literal["ok"]
    service: str
    version: str
    environment: str
    demo_mode: bool
    phase: str
    dependencies: dict[str, str]


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="Estado da API",
    description="Confirma que a API está no ar. Não testa provedores nem banco.",
)
def health() -> HealthResponse:
    settings = get_settings()
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.version,
        environment=settings.environment,
        demo_mode=settings.demo_mode,
        phase="1 - Fundacao",
        dependencies={
            "database": "not_configured",
            "model_providers": "not_configured",
            "orchestrator": "not_configured",
        },
    )
