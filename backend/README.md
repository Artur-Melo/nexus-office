# Backend — Nexus Office

Esqueleto da API em **Python + FastAPI**. A Fase 1 entrega apenas o endpoint de
saúde; não há banco, agentes, integração com modelos ou execução de ferramentas.

## Requisitos

- Python 3.11 ou superior
- pip

## Instalação e execução

```powershell
cd D:\MultiIA\nexus-office\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

- Saúde: `http://127.0.0.1:8000/api/health`
- Swagger: `http://127.0.0.1:8000/docs`

O servidor escuta apenas em `127.0.0.1` por padrão (uso local).

## Estrutura

```
backend/
├── requirements.txt
└── app/
    ├── main.py        # aplicação, CORS e registro de rotas
    ├── core/config.py # variáveis de ambiente, valores seguros por padrão
    ├── api/
    │   ├── router.py  # agregação dos roteadores
    │   └── routes/    # endpoints por domínio (hoje: health)
    ├── db/            # reservado para persistência (Fase 2)
    └── services/      # reservado para regras de domínio (Fase 2)
```

## Configuração

As variáveis estão descritas em `../.env.example`. Copie para `.env` na raiz do
projeto (o backend também aceita `backend/.env`). O arquivo `.env` é ignorado
pelo Git.

Nenhuma chave de API é necessária para executar a Fase 1.

## Decisões

- **FastAPI**: validação, OpenAPI automático e suporte assíncrono, necessários
  quando agentes aguardarem respostas de modelos.
- **Sem ORM agora**: incluir SQLAlchemy sem uso seria peso e complexidade.
- **CORS restrito**: apenas as origens locais do Vite.
- **Sem valores falsos**: dependências não configuradas são reportadas como
  `not_configured`, nunca como “online”.
