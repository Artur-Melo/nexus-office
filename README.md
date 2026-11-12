# Nexus Office

> Escritório digital pessoal para gerenciamento e orquestração de agentes de IA.

O **Nexus Office** é uma plataforma modular em que o usuário atua como **diretor** de um
escritório composto por agentes de IA especializados. A **Fase 2 — Persistência e dados reais**
transformou o protótipo visual em uma aplicação funcional: projetos e agentes são cadastrados,
editados e excluídos em um banco SQLite local, e o Nexus HQ exibe apenas dados reais.

> **Estado atual:** Fase 2. Nenhum agente é executado e nenhum provedor de modelos está
> conectado. As telas de projetos e agentes usam a API local; o HQ agrega contadores e
> atividade registrados no banco.

---

## Visão geral

| Item | Descrição |
| --- | --- |
| Nome | Nexus Office (`nexus-office`) |
| Local | `D:\MultiIA\nexus-office` |
| Fase | 2 — Persistência e dados reais |
| Frontend | React 19 + TypeScript + Vite (CSS próprio, sem framework de UI) |
| Backend | Python + FastAPI, organizado em camadas |
| Persistência | SQLite local (`data/nexus.db`) com SQLAlchemy e migrações Alembic |
| Testes | pytest (backend) e Vitest + Testing Library (frontend) |
| Modelos | 9Router e Ollama — apenas referência, sem integração funcional |
| Automação | n8n e LangGraph — planejados para fases futuras |

## O que a Fase 2 entrega

- Banco SQLite criado automaticamente no startup, com migrações versionadas.
- CRUD completo de **projetos**: listar, criar, ver detalhes, editar e excluir com
  confirmação; nome, descrição, status e datas automáticas.
- CRUD completo de **agentes** como configurações persistidas: nome, função, descrição,
  modelo preferencial e status (ativo, pausado ou em configuração). Sem execução.
- Busca e filtro por status nas duas listas.
- **Nexus HQ** com total de agentes, agentes ativos, total de projetos e projetos em
  andamento, além de atividade recente gerada por operações reais.
- Camada HTTP centralizada no frontend (`src/lib/api.ts`), tipagem TypeScript, estados de
  carregamento, erro, vazio e feedback por toasts.
- API vinculada a `127.0.0.1`, CORS restrito e validação no backend.

## Estrutura do repositório

```
nexus-office/
├── frontend/                 # React + TypeScript + Vite
│   └── src/
│       ├── components/       # Layout, UI, formulários, modal, toasts, ícones
│       ├── config/           # Navegação e referências de provedores
│       ├── hooks/            # useApiQuery e utilitários de busca
│       ├── lib/              # Cliente HTTP, formatação, roteador, erros de formulário
│       ├── pages/            # HQ, Projects, Agents e demais módulos
│       ├── styles/           # Design tokens e estilos globais
│       ├── test/             # Configuração do Vitest/Testing Library
│       └── types/            # Contratos da API em TypeScript
├── backend/                  # API Python + FastAPI
│   ├── alembic/              # Migrações versionadas
│   ├── app/
│   │   ├── api/              # Rotas e tratamento padronizado de erros
│   │   ├── core/             # Configuração e exceções de domínio
│   │   ├── db/               # Engine, sessão, tipos UTC e migrações
│   │   ├── models/           # Tabelas SQLAlchemy
│   │   ├── repositories/     # Consultas SQL
│   │   ├── schemas/          # Contratos Pydantic
│   │   └── services/         # Regras de negócio e transações
│   └── tests/                # pytest
├── data/                     # Banco local (ignorado pelo Git)
├── docs/                     # Documentação do projeto
├── scripts/                  # Scripts de apoio para Windows/PowerShell
├── AGENTS.md                 # Instruções para sessões e agentes
├── .env.example              # Modelo de variáveis de ambiente (sem credenciais)
└── README.md
```

## Como executar

Pré-requisitos: **Node.js 20+**, **npm** e **Python 3.11+**.

### 1. Backend

```powershell
cd D:\MultiIA\nexus-office\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements-dev.txt
uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Na primeira execução, as migrações criam `data/nexus.db` automaticamente.

- Saúde: `http://127.0.0.1:8000/api/health`
- Swagger: `http://127.0.0.1:8000/docs`

### 2. Frontend

```powershell
cd D:\MultiIA\nexus-office\frontend
npm.cmd install
npm.cmd run dev
```

Acesse `http://127.0.0.1:5173`. O frontend consome a API em `http://127.0.0.1:8000`
(configurável por `VITE_API_BASE_URL`).

### 3. Scripts auxiliares

```powershell
# Instala dependências de frontend e backend
.\scripts\setup.ps1

# Sobe frontend e backend em janelas separadas
.\scripts\dev.ps1
```

## Endpoints da API

| Método | Rota | Descrição |
| --- | --- | --- |
| GET | `/api/health` | Estado da API e checagem real do banco |
| GET | `/api/projects` | Lista projetos (`status`, `q`) |
| POST | `/api/projects` | Cria projeto |
| GET | `/api/projects/{id}` | Detalha projeto |
| PATCH | `/api/projects/{id}` | Atualiza projeto |
| DELETE | `/api/projects/{id}` | Exclui projeto |
| GET | `/api/agents` | Lista agentes (`status`, `q`) |
| POST | `/api/agents` | Cria agente (configuração) |
| GET | `/api/agents/{id}` | Detalha agente |
| PATCH | `/api/agents/{id}` | Atualiza agente |
| DELETE | `/api/agents/{id}` | Exclui agente |
| GET | `/api/hq/summary` | Contadores reais e atividade recente |

Erros seguem o formato `{"error": {"code", "message", "details?"}}`.

## Banco de dados e migrações

- Arquivo local: `data/nexus.db` (ignorado pelo Git).
- Tabelas: `projects`, `agents`, `activity_events` e `alembic_version`.
- Migrações em `backend/alembic/versions/`; aplicadas no startup da API.
- Comandos úteis:

```powershell
cd D:\MultiIA\nexus-office\backend
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\alembic.exe revision --autogenerate -m "descricao"
```

## Testes

```powershell
# Backend
cd D:\MultiIA\nexus-office\backend
.\.venv\Scripts\python.exe -m pytest

# Frontend
cd D:\MultiIA\nexus-office\frontend
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

Resultado da Fase 2: **18 testes de backend** e **20 testes de frontend** aprovados, além
de build de produção e validação E2E com banco temporário.

## Documentação

- [01 — Visão geral](docs/01-visao-geral.md)
- [02 — Arquitetura](docs/02-arquitetura.md)
- [03 — Módulos e responsabilidades](docs/03-modulos.md)
- [04 — Comunicação entre agentes](docs/04-comunicacao-agentes.md)
- [05 — Modelos locais e na nuvem](docs/05-modelos-locais-e-nuvem.md)
- [06 — Segurança e permissões](docs/06-seguranca-permissoes.md)
- [07 — Roadmap](docs/07-roadmap.md)
- [08 — API e persistência](docs/08-api-e-persistencia.md)

## Segurança

- Nenhuma credencial é versionada. Use `.env` (ignorado pelo Git) a partir de `.env.example`.
- O backend escuta apenas em `127.0.0.1` por padrão (uso local).
- CORS restrito às origens do Vite local.
- Consultas parametrizadas via SQLAlchemy; erros internos não são expostos ao cliente.
- Exclusões exigem confirmação na interface.
- Nenhum modelo é chamado e nenhum comando é executado nesta fase.

## Licença

Projeto pessoal. Todos os direitos reservados.
