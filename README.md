# Nexus Office

> Escritório digital pessoal para gerenciamento e orquestração de agentes de IA.

O **Nexus Office** é uma plataforma modular em que o usuário atua como **diretor** de um
escritório composto por agentes de IA especializados. A **Fase 3 — Execução** conecta o
escritório ao 9Router: o catálogo real de modelos é lido pela API, uma tarefa é executada de
verdade e o resultado fica registrado no banco local, com modelo solicitado, modelo resolvido,
uso de tokens e latência.

> **Estado atual:** Fase 3. A integração com o 9Router é real e verificada, o catálogo tem 424
> modelos e execuções reais são persistidas. O Ollama, a IA local, n8n, o LangGraph e os
> workflows visuais continuam fora de escopo.

---

## Visão geral

| Item | Descrição |
| --- | --- |
| Nome | Nexus Office (`nexus-office`) |
| Local | `D:\MultiIA\nexus-office` |
| Fase | 3 — Execução |
| Frontend | React 19 + TypeScript + Vite (CSS próprio, sem framework de UI) |
| Backend | Python + FastAPI, organizado em camadas |
| Persistência | SQLite local (`data/nexus.db`) com SQLAlchemy e migrações Alembic |
| Testes | pytest (backend) e Vitest + Testing Library (frontend) |
| Modelos | **9Router — integração real** (única); Ollama apenas referência |
| Credencial | Windows Credential Manager (`keyring`) ou `NINEROUTER_API_KEY` |
| Automação | n8n e LangGraph — planejados para fases futuras |

## O que a Fase 3 entrega

### Conexão segura com o 9Router

- Configuração persistida em `integration_settings`: base URL (padrão
  `http://127.0.0.1:20128/v1`) e permissão de acesso remoto.
- Chave guardada no **Windows Credential Manager** (`keyring` / `WinVaultKeyring`); alternativa
  explícita por `NINEROUTER_API_KEY` no ambiente do backend.
- A chave **nunca** é devolvida pela API, nem parcialmente, nem vai para log ou Git. O status
  informa apenas se existe e de onde veio.
- Por padrão só endereços de loopback são aceitos; acesso remoto exige
  `allow_remote = true` explícito.
- `GET /api/integrations/9router/status` faz verificação **real** de conexão e devolve
  latência, contagem de modelos e erros já sanitizados.

### Catálogo real de modelos

- `GET /v1/models` do 9Router normalizado em `model_catalog`, com `owned_by`, detecção de
  **combo**, contexto, tokens máximos e capacidades.
- Cache local com TTL de **5 minutos** e atualização manual (`POST /api/models/refresh`).
- Em falha do 9Router com cache existente, a resposta vem marcada como `stale`; sem cache, o
  erro é propagado.
- Busca e filtro por provedor na tela **Nexus Models**.

### Execução síncrona de tarefas

- `POST /api/executions` envia uma entrada ao 9Router e espera a resposta (tempo limite
  configurável, até 120 s).
- O estado `running` é **persistido antes** da chamada externa; depois a execução recebe
  `succeeded`, `failed` ou `timeout`.
- **Modelo solicitado** e **modelo resolvido** são gravados separadamente — o 9Router decide o
  fallback, o Nexus apenas registra.
- Modelo preferencial do agente é opcional e serve como padrão; a execução pode sobrescrevê-lo.
- Histórico persistido, com erro sanitizado, uso de tokens e latência.

### Interface

- **Nexus Models**: conexão, configuração, teste de conexão e catálogo com busca e filtros.
- **Nexus Executions**: formulário de execução, resposta da última execução e histórico.
- **Nexus Agents**: modelo preferencial escolhido a partir do catálogo real.
- **Nexus HQ**: contadores de execução, últimas execuções e estado real do 9Router.

### Herdado da Fase 2 (mantido)

- Banco SQLite criado automaticamente no startup, com migrações versionadas.
- CRUD completo de **projetos** e **agentes**, busca, filtros, estados vazios e toasts.
- Camada HTTP centralizada no frontend, tipagem TypeScript e validação no backend.
- API vinculada a `127.0.0.1`, CORS restrito e erros padronizados.

## Estrutura do repositório

```
nexus-office/
├── frontend/                 # React + TypeScript + Vite
│   └── src/
│       ├── components/       # Layout, UI, formulários, modal, toasts, ícones
│       ├── config/           # Navegação e referências de provedores
│       ├── hooks/            # useApiQuery e utilitários de busca
│       ├── lib/              # Cliente HTTP, formatação, roteador, erros de formulário
│       ├── pages/            # HQ, Models, Agents, Executions, Projects e demais módulos
│       ├── styles/           # Design tokens e estilos globais
│       ├── test/             # Configuração do Vitest/Testing Library
│       └── types/            # Contratos da API em TypeScript
├── backend/                  # API Python + FastAPI
│   ├── alembic/              # Migrações versionadas
│   ├── app/
│   │   ├── api/              # Rotas, dependências e tratamento padronizado de erros
│   │   ├── core/             # Configuração, segredos e exceções de domínio
│   │   ├── db/               # Engine, sessão, tipos UTC e migrações
│   │   ├── models/           # Tabelas SQLAlchemy
│   │   ├── repositories/     # Consultas SQL
│   │   ├── schemas/          # Contratos Pydantic
│   │   └── services/         # Regras de negócio, 9Router, catálogo e execuções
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
| GET | `/api/hq/summary` | Contadores reais, atividade e últimas execuções |
| GET | `/api/integrations/9router/status` | Estado real da conexão (sem expor a chave) |
| PUT | `/api/integrations/9router/config` | Salva base URL, permissão remota e chave |
| POST | `/api/integrations/9router/test` | Testa a conexão com a configuração salva |
| GET | `/api/models` | Catálogo do 9Router (`q`, `provider`, `refresh`) |
| POST | `/api/models/refresh` | Força a atualização do catálogo |
| POST | `/api/executions` | Executa uma tarefa (HTTP 201 mesmo se falhar) |
| GET | `/api/executions` | Histórico (`agent_id`, `status`, `limit`) |
| GET | `/api/executions/{id}` | Detalha uma execução |

Erros seguem o formato `{"error": {"code", "message", "details?"}}`.

## Banco de dados e migrações

- Arquivo local: `data/nexus.db` (ignorado pelo Git).
- Tabelas: `projects`, `agents`, `activity_events`, `integration_settings`,
  `model_catalog`, `executions` e `alembic_version`.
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

Resultado da Fase 3: **58 testes de backend** e **35 testes de frontend** aprovados, além
de build de produção e validação E2E contra o 9Router real.

## Configuração da integração

A chave pode ser salva pela interface (**Nexus Models → Salvar configuração**), que a grava no
Windows Credential Manager, ou definida no ambiente do backend:

```powershell
$env:NINEROUTER_API_KEY = "sua-chave"
```

Variáveis relevantes (todas opcionais):

| Variável | Padrão | Efeito |
| --- | --- | --- |
| `NINEROUTER_BASE_URL` | `http://127.0.0.1:20128/v1` | Endereço usado antes de salvar a configuração |
| `NINEROUTER_API_KEY` | vazio | Credencial alternativa ao Credential Manager |
| `NINEROUTER_TIMEOUT_SECONDS` | `120` | Tempo limite das chamadas (1–300 s) |
| `NINEROUTER_ALLOW_REMOTE` | `false` | Permite endereço fora do loopback |
| `NEXUS_KEYRING_ENABLED` | `true` | Desabilite em ambientes sem Credential Manager |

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
- A chave do 9Router fica no **Windows Credential Manager** ou no ambiente do backend — nunca
  no SQLite, nunca no bundle do navegador, nunca em log.
- O backend escuta apenas em `127.0.0.1` por padrão (uso local).
- CORS restrito às origens do Vite local.
- O 9Router é acessado por loopback por padrão; acesso remoto exige autorização explícita.
- Consultas parametrizadas via SQLAlchemy; erros internos não são expostos ao cliente.
- Erros do 9Router são sanitizados antes de serem persistidos ou exibidos.
- Exclusões exigem confirmação na interface.
- O Nexus **não** reimplementa o fallback de modelos: quem decide é o 9Router.

## Licença

Projeto pessoal. Todos os direitos reservados.
