# 08 — API e persistência

Este documento descreve o contrato HTTP e o esquema de dados entregues na **Fase 2**.
Nada aqui representa execução de agentes ou integração com provedores: a API gerencia
**configurações persistidas** e **indicadores reais** derivados do banco local.

- Base local: `http://127.0.0.1:8000`
- Prefixo: `/api`
- Formato: JSON, UTF-8
- Datas: ISO 8601 em UTC (ex.: `2026-11-11T12:00:00Z`)
- Documentação interativa: `http://127.0.0.1:8000/docs`

---

## 1. Saúde

### `GET /api/health`

Confirma que a API responde e que o banco local aceita uma consulta (`SELECT 1`).
Dependências não configuradas são reportadas honestamente.

**Resposta 200**

```json
{
  "status": "ok",
  "service": "Nexus Office API",
  "version": "0.2.0",
  "environment": "development",
  "demo_mode": false,
  "phase": "2 - Persistencia",
  "dependencies": {
    "database": "ok",
    "model_providers": "not_configured",
    "orchestrator": "not_configured"
  }
}
```

- `status`: `ok` ou `degraded` (quando o banco falha).
- `dependencies.model_providers` e `dependencies.orchestrator` permanecem
  `not_configured` até as fases seguintes.

---

## 2. Projetos

Status permitidos: `planning`, `active`, `on_hold`, `completed`.

### `GET /api/projects`

Lista projetos, opcionalmente filtrados.

| Query | Tipo | Descrição |
| --- | --- | --- |
| `status` | enum | filtra por status |
| `q` | texto (máx. 120) | busca em nome e descrição, sem diferenciar maiúsculas |

**Resposta 200**

```json
[
  {
    "id": 1,
    "name": "Portal 2026",
    "description": "Reestruturar o portal institucional.",
    "status": "active",
    "created_at": "2026-11-10T10:00:00Z",
    "updated_at": "2026-11-11T12:00:00Z"
  }
]
```

Lista vazia é `[]` — nunca dados de exemplo.

### `POST /api/projects`

**Corpo**

```json
{
  "name": "Portal 2026",
  "description": "Reestruturar o portal institucional.",
  "status": "planning"
}
```

- `name`: obrigatório, 1–120 caracteres após remover espaços.
- `description`: opcional, até 2000 caracteres.
- `status`: opcional, padrão `planning`.

**Resposta 201** com o projeto criado. Também registra `project.created` em
`activity_events`.

### `GET /api/projects/{id}`

Retorna o projeto ou `404 not_found`.

### `PATCH /api/projects/{id}`

Atualização parcial. Aceita `name`, `description` e `status`. Pelo menos um campo deve ser
enviado; campos enviados como `null` são rejeitados. Registra `project.updated`.

**Resposta 200** com o projeto atualizado.

### `DELETE /api/projects/{id}`

**Resposta 204** sem corpo. Registra `project.deleted` preservando o nome no histórico.
Projeto inexistente retorna `404`.

---

## 3. Agentes

Status permitidos: `active`, `paused`, `configuring`.

Um agente é **configuração persistida**. Não há execução, chamada de modelo ou uso de
ferramentas nesta fase.

### `GET /api/agents`

| Query | Tipo | Descrição |
| --- | --- | --- |
| `status` | enum | filtra por status |
| `q` | texto (máx. 120) | busca em nome, função e descrição |

**Resposta 200**

```json
[
  {
    "id": 3,
    "name": "Helena",
    "role": "Pesquisadora",
    "description": "Levanta fontes e organiza referências.",
    "preferred_model": "9router/oc/deepseek-v4.1-flash-free",
    "status": "active",
    "created_at": "2026-11-10T10:00:00Z",
    "updated_at": "2026-11-11T12:00:00Z"
  }
]
```

### `POST /api/agents`

**Corpo**

```json
{
  "name": "Helena",
  "role": "Pesquisadora",
  "description": "Levanta fontes e organiza referências.",
  "preferred_model": "9router/oc/deepseek-v4.1-flash-free",
  "status": "configuring"
}
```

- `name`: obrigatório, 1–120 caracteres.
- `role`: obrigatório, 1–80 caracteres (somente espaços é inválido).
- `description`: opcional, até 2000 caracteres.
- `preferred_model`: opcional, até 120 caracteres; é apenas referência textual.
- `status`: opcional, padrão `configuring`.

**Resposta 201**. Registra `agent.created`.

### `GET /api/agents/{id}`

Retorna o agente ou `404 not_found`.

### `PATCH /api/agents/{id}`

Atualização parcial de `name`, `role`, `description`, `preferred_model` e `status`.
Registra `agent.updated`.

### `DELETE /api/agents/{id}`

**Resposta 204**. Registra `agent.deleted`.

---

## 4. Painel do HQ

### `GET /api/hq/summary`

Agrega contadores reais e as 8 atividades mais recentes. Não recebe parâmetros.

**Resposta 200**

```json
{
  "agents": { "total": 2, "active": 1, "paused": 1, "configuring": 0 },
  "projects": { "total": 3, "active": 2, "completed": 1 },
  "recent_activity": [
    {
      "id": 9,
      "kind": "project.created",
      "entity_type": "project",
      "entity_id": 1,
      "message": "Projeto \"Portal 2026\" criado.",
      "created_at": "2026-11-11T12:00:00Z"
    }
  ]
}
```

Com o banco vazio, todos os contadores são `0` e `recent_activity` é `[]`. O frontend
mostra estados vazios elaborados em vez de inventar atividade.

---

## 5. Erros

Formato único:

```json
{
  "error": {
    "code": "validation_error",
    "message": "Dados inválidos.",
    "details": [{ "field": "name", "message": "String should have at least 1 character" }]
  }
}
```

| HTTP | `code` | Quando ocorre |
| --- | --- | --- |
| 404 | `not_found` | recurso inexistente |
| 409 | `conflict` | nome duplicado (sem diferenciar maiúsculas) |
| 422 | `validation_error` | payload inválido; inclui `details` por campo |
| 500 | `internal_error` | falha inesperada; sem stack trace ou detalhe interno |

O `details` é opcional e existe apenas em erros de validação.

---

## 6. Persistência

### Arquivo e conexão

- SQLite em `data/nexus.db` (ignorado pelo Git).
- `NEXUS_DATABASE_URL` pode apontar para outro arquivo; caminhos relativos são resolvidos a
  partir da raiz do projeto.
- O startup executa `alembic upgrade head`; não há `create_all` em produção.
- Testes usam SQLite em memória e `create_app(run_migrations=False)`.

### `projects`

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | inteiro | chave primária |
| `name` | texto(120) | obrigatório, único, sem diferenciar maiúsculas |
| `description` | texto | padrão vazio |
| `status` | texto(20) | `planning`, `active`, `on_hold`, `completed` |
| `created_at` | data UTC | automático |
| `updated_at` | data UTC | atualizado a cada alteração |

### `agents`

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | inteiro | chave primária |
| `name` | texto(120) | obrigatório, único |
| `role` | texto(80) | obrigatório |
| `description` | texto | padrão vazio |
| `preferred_model` | texto(120) | padrão vazio; sem execução |
| `status` | texto(20) | `active`, `paused`, `configuring` |
| `created_at` | data UTC | automático |
| `updated_at` | data UTC | atualizado a cada alteração |

### `activity_events`

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | inteiro | chave primária |
| `kind` | texto(40) | `project.created`, `project.updated`, `project.deleted`, `agent.created`, `agent.updated`, `agent.deleted` |
| `entity_type` | texto(20) | `project` ou `agent` |
| `entity_id` | inteiro opcional | referência lógica; sem FK para preservar histórico |
| `message` | texto(300) | frase exibida no HQ |
| `created_at` | data UTC | ordenação da atividade recente |

A atividade é gravada **na mesma transação** da operação de CRUD. Se a operação falha,
nada é registrado. Excluir um recurso não apaga seu histórico.

### `alembic_version`

Controla a revisão aplicada. A migração inicial é
`backend/alembic/versions/02186767c054_initial_schema.py`.

---

## 7. Camadas e responsabilidades

```
api (HTTP) → services (regras) → repositories (SQL) → models (ORM) → SQLite
```

- `app/api`: rotas, dependências e tradução de exceções de domínio.
- `app/services`: unicidade, transações e registro de atividade.
- `app/repositories`: única camada que monta consultas.
- `app/models`: tabelas SQLAlchemy.
- `app/schemas`: contratos Pydantic.
- `app/db`: engine, sessão, `UTCDateTime` e execução de migrações.

Nenhuma consulta SQL é concatenada com entrada do usuário: os filtros usam parâmetros do
SQLAlchemy.

---

## 8. Frontend

- Cliente único em `frontend/src/lib/api.ts` (`projectsApi`, `agentsApi`, `hqApi`,
  `systemApi`) com `ApiError` padronizado.
- Contratos espelhados em `frontend/src/types/api.ts`.
- `useApiQuery` centraliza carregamento, erro e recarga.
- `VITE_API_BASE_URL` define a base da API; padrão `http://127.0.0.1:8000`.
- Nenhum segredo no bundle: variáveis `VITE_` são públicas por definição.

---

## 9. Segurança

- Servidor vinculado a `127.0.0.1` por padrão.
- CORS restrito a `http://localhost:5173` e `http://127.0.0.1:5173`
  (configurável por `NEXUS_CORS_ORIGINS`).
- Erros 500 não expõem detalhes internos.
- Operações destrutivas exigem confirmação na interface.
- `.env`, `data/` e arquivos `*.db` não são versionados.
- Nenhuma credencial é necessária para executar a Fase 2.

---

## 10. Testes e validação

- Backend: `pytest` cobre CRUD, validações, duplicidade, filtros, atividade, saúde e
  migrações.
- Frontend: `vitest` cobre cliente HTTP, projetos, agentes e HQ.
- Validação E2E manual automatizada com banco temporário e porta separada, sem tocar no
  banco real.
- Comandos em `AGENTS.md` e no `README.md`.
