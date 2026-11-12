"""Endpoint de saúde.

Regra: não simular dependências. O banco é testado com `SELECT 1`; o estado
dos provedores reflete apenas se existe credencial configurada.
"""

from typing import Literal

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.secrets import secret_store
from app.db.session import get_db

router = APIRouter()


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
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
    description="Confirma que a API e o banco local estão operacionais.",
)
def health(db: Session = Depends(get_db)) -> HealthResponse:
    settings = get_settings()
    try:
        db.execute(text("SELECT 1"))
        database_status = "ok"
    except Exception:  # pragma: no cover - falha de infraestrutura
        database_status = "error"

    return HealthResponse(
        status="ok" if database_status == "ok" else "degraded",
        service=settings.app_name,
        version=settings.version,
        environment=settings.environment,
        demo_mode=settings.demo_mode,
        phase="3 - Integracao",
        dependencies={
            "database": database_status,
            "model_providers": (
                "configured" if secret_store.has_api_key() else "not_configured"
            ),
            "orchestrator": "not_configured",
        },
    )
