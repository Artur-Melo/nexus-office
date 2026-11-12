"""Endpoints de configuração e diagnóstico do 9Router."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_ninerouter_client
from app.db.session import get_db
from app.schemas.integration import (
    IntegrationConfigUpdate,
    IntegrationStatus,
    IntegrationTestResult,
)
from app.services.integrations import IntegrationService
from app.services.ninerouter import NineRouterClient

router = APIRouter(prefix="/integrations/9router", tags=["integração"])


def _service(db: Session, client: NineRouterClient) -> IntegrationService:
    return IntegrationService(db, client=client)


@router.get(
    "/status",
    response_model=IntegrationStatus,
    summary="Estado da conexão com o 9Router",
)
def get_status(
    db: Session = Depends(get_db),
    client: NineRouterClient = Depends(get_ninerouter_client),
) -> IntegrationStatus:
    return _service(db, client).status()


@router.put(
    "/config",
    response_model=IntegrationStatus,
    summary="Salvar endereço e credencial do 9Router",
)
def update_config(
    payload: IntegrationConfigUpdate,
    db: Session = Depends(get_db),
    client: NineRouterClient = Depends(get_ninerouter_client),
) -> IntegrationStatus:
    return _service(db, client).update_config(payload)


@router.post(
    "/test",
    response_model=IntegrationTestResult,
    summary="Testar a conexão com o 9Router",
)
def test_connection(
    db: Session = Depends(get_db),
    client: NineRouterClient = Depends(get_ninerouter_client),
) -> IntegrationTestResult:
    return _service(db, client).test()
