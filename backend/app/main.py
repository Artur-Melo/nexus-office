"""Ponto de entrada da API do Nexus Office.

Fase 3: integração real com o 9Router, catálogo de modelos e execução
síncrona de tarefas. A configuração, a credencial e a comunicação com o
9Router ficam sempre no backend; o frontend nunca recebe a chave.

Executar a partir de `backend/`:
    uvicorn app.main:app --reload --port 8000
"""

from __future__ import annotations

import logging
from contextlib import asynccontextmanager
from collections.abc import AsyncIterator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.errors import register_exception_handlers
from app.api.router import api_router
from app.core.config import get_settings
from app.db.migrations import upgrade_to_head

logger = logging.getLogger(__name__)
settings = get_settings()


def create_app(*, run_migrations: bool = True) -> FastAPI:
    """Cria a aplicação.

    `run_migrations=False` é usado pelos testes para não tocar no banco real;
    a estrutura de teste é criada em memória pelo próprio fixture.
    """

    @asynccontextmanager
    async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
        if run_migrations:
            upgrade_to_head()
        else:
            logger.info("Migrações automáticas desativadas (ambiente de teste).")
        yield

    application = FastAPI(
        title=settings.app_name,
        version=settings.version,
        description=(
            "API local do Nexus Office. Gerencia projetos e agentes, consulta o catálogo "
            "do 9Router e executa tarefas simples, sempre pelo backend."
        ),
        docs_url="/docs",
        redoc_url=None,
        lifespan=lifespan,
    )

    application.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_credentials=False,
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    register_exception_handlers(application)
    application.include_router(api_router, prefix="/api")

    @application.get("/", include_in_schema=False)
    def root() -> dict[str, str]:
        return {
            "name": settings.app_name,
            "version": settings.version,
            "docs": "/docs",
            "health": "/api/health",
            "hq": "/api/hq/summary",
            "projects": "/api/projects",
            "agents": "/api/agents",
            "models": "/api/models",
            "executions": "/api/executions",
            "integration": "/api/integrations/9router/status",
        }

    return application


app = create_app()


if __name__ == "__main__":  # pragma: no cover - conveniência local
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.is_development,
    )
