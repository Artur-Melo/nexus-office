"""Ponto de entrada da API do Nexus Office.

Fase 1: apenas saúde da aplicação e metadados. Não há banco, agentes,
integração com modelos ou execução de ferramentas.

Executar a partir de `backend/`:
    uvicorn app.main:app --reload --port 8000
"""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import get_settings

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=settings.version,
    description=(
        "Esqueleto da API do Nexus Office. Nenhuma integração está ativa nesta fase: "
        "os endpoints apenas reportam o estado da própria aplicação."
    ),
    docs_url="/docs",
    redoc_url=None,
)

# CORS restrito às origens locais do frontend. Sem credenciais compartilhadas.
app.add_middleware(
    CORSMiddleware,
    allow_origins=list(settings.cors_origins),
    allow_credentials=False,
    allow_methods=["GET"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix="/api")


@app.get("/", include_in_schema=False)
def root() -> dict[str, str]:
    return {
        "name": settings.app_name,
        "version": settings.version,
        "docs": "/docs",
        "health": "/api/health",
    }


if __name__ == "__main__":  # pragma: no cover - conveniência local
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.is_development,
    )
