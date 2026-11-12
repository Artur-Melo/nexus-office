"""Agrega as rotas da API sob um único roteador.

Novos módulos registram seus roteadores aqui.
"""

from fastapi import APIRouter

from app.api.routes import agents, executions, health, hq, integrations, models, projects

api_router = APIRouter()
api_router.include_router(health.router, tags=["sistema"])
api_router.include_router(projects.router)
api_router.include_router(agents.router)
api_router.include_router(hq.router)
api_router.include_router(integrations.router)
api_router.include_router(models.router)
api_router.include_router(executions.router)
