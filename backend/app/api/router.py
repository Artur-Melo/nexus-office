"""Agrega as rotas da API sob um único roteador.

Novos módulos (agents, projects, models) registram seus roteadores aqui.
"""

from fastapi import APIRouter

from app.api.routes import health

api_router = APIRouter()
api_router.include_router(health.router, tags=["sistema"])
