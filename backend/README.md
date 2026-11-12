# Backend — Nexus Office

API em **Python + FastAPI** para projetos, agentes e indicadores do Nexus HQ.
A Fase 2 adiciona persistência SQLite, migrações versionadas e CRUD real. Nenhum agente é
executado, nenhum modelo é chamado e nenhuma ferramenta externa é acessada.

## Requisitos

- Python 3.11 ou superior
- pip

## Instalação e execução

```powershell
cd D:\MultiIA\nexus-office\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- Saúde: `http://127.0.0.1:8000/api/health`
- Swagger: `http://127.0.0.1:8000/docs`

O servidor escuta apenas em `127.0.0.1` por padrão (uso local).

## Estrutura

```
backend/
├── alembic.ini
├── alembic/                 # Ambiente e migrações versionadas
├── requirements.txt
├── requirements-dev.txt     # Inclui pytest e httpx
├── pytest.ini
├── tests/                   # Testes de CRUD, HQ, saúde e migrações
└── app/
    ├── main.py              # Aplicação, CORS, lifespan e rotas
    ├── core/
    │   ├── config.py        # Variáveis de ambiente e caminhos
    │   └── exceptions.py    # NotFoundError, ConflictError, ValidationError
    ├── api/
    │   ├── errors.py        # Respostas de erro padronizadas
    │   ├── router.py        # Agregação dos roteadores
    │   └── routes/          # health, projects, agents, hq
    ├── db/
    │   ├── base.py          # Base declarativa, convenções e timestamps
    │   ├── session.py       # Engine, sessão e dependência get_db
    │   ├── types.py         # UTCDateTime
    │   └── migrations.py    # upgrade_to_head()
    ├── models/              # Project, Agent, ActivityEvent
    ├── repositories/        # Consultas SQL (SQLAlchemy)
    ├── schemas/             # Contratos Pydantic
    └── services/            # Regras de negócio e transações
```

## Camadas

```
api (HTTP) → services (regras) → repositories (SQL) → models (ORM) → SQLite
```

- A API não monta SQL nem decide regras de negócio.
- Serviços não conhecem HTTP: levantam exceções de domínio.
- Repositórios são a única camada com consultas.
- Atividade (`activity_events`) é gravada na mesma transação da operação.

## Banco de dados

- URL padrão: `sqlite:///<raiz-do-projeto>/data/nexus.db`.
- Caminhos relativos são resolvidos a partir da raiz do projeto, não do diretório atual.
- O startup aplica `alembic upgrade head` automaticamente.
- Testes usam SQLite em memória e `create_app(run_migrations=False)`.
- Datas são gravadas e devolvidas em UTC.

Migrações:

```powershell
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\alembic.exe revision --autogenerate -m "descricao"
```

## Testes

```powershell
.\.venv\Scripts\python.exe -m pytest
```

Os testes cobrem criação, leitura, edição, exclusão, validações, duplicidade, filtros,
persistência, atividade do HQ, saúde e aplicação das migrações em banco temporário.

## Configuração

As variáveis estão descritas em `../.env.example`. Copie para `.env` na raiz do
projeto (o backend também aceita `backend/.env`). O arquivo `.env` é ignorado pelo Git.

Nenhuma chave de API é necessária para executar a Fase 2. Chaves de provedores
permanecem apenas no backend e não são usadas nesta fase.

## Decisões

- **SQLAlchemy + Alembic**: ORM tipado e migrações versionadas sem `create_all` em produção.
- **SQLite**: zero instalação e arquivo único; a camada de repositórios isola o motor para
  uma eventual migração para PostgreSQL.
- **Pydantic**: validação declarativa e contratos explícitos na borda HTTP.
- **FastAPI**: validação, OpenAPI automático e suporte assíncrono.
- **CORS restrito**: apenas as origens locais do Vite.
- **Sem valores falsos**: dependências não configuradas são reportadas como
  `not_configured`, nunca como “online”.
