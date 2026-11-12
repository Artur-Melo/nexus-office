"""Dependências compartilhadas das rotas."""

from __future__ import annotations

from fastapi import Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.services.integrations import IntegrationService
from app.services.ninerouter import NineRouterClient


def get_ninerouter_client(db: Session = Depends(get_db)) -> NineRouterClient:
    """Cliente já apontando para a configuração vigente.

    As rotas recebem este cliente por injeção para que os testes possam
    substituí-lo sem tocar no 9Router real.
    """
    return IntegrationService(db).build_client()
