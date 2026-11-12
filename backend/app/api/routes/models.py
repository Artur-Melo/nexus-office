"""Endpoints do catálogo de modelos do 9Router."""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_ninerouter_client
from app.db.session import get_db
from app.schemas.model import ModelCatalogRead
from app.services.catalog import CatalogService
from app.services.ninerouter import NineRouterClient

router = APIRouter(prefix="/models", tags=["modelos"])


@router.get("", response_model=ModelCatalogRead, summary="Listar catálogo de modelos")
def list_models(
    q: str | None = Query(default=None, max_length=120, description="Busca por nome ou provedor"),
    provider: str | None = Query(default=None, max_length=80, description="Filtra por owned_by"),
    refresh: bool = Query(default=False, description="Força atualização do catálogo"),
    db: Session = Depends(get_db),
    client: NineRouterClient = Depends(get_ninerouter_client),
) -> ModelCatalogRead:
    return CatalogService(db, client).list_models(search=q, provider=provider, refresh=refresh)


@router.post("/refresh", response_model=ModelCatalogRead, summary="Atualizar catálogo")
def refresh_models(
    db: Session = Depends(get_db),
    client: NineRouterClient = Depends(get_ninerouter_client),
) -> ModelCatalogRead:
    return CatalogService(db, client).list_models(refresh=True)
