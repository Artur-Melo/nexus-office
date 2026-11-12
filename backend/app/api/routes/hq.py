"""Endpoint de resumo do painel HQ (somente leitura)."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.schemas.hq import HqSummary
from app.services.hq import HqService

router = APIRouter(prefix="/hq", tags=["painel"])


@router.get("/summary", response_model=HqSummary, summary="Indicadores e atividade recente")
def get_summary(db: Session = Depends(get_db)) -> HqSummary:
    return HqService(db).summary()
