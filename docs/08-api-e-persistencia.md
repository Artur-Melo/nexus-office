# 08 — API e persistência

Este documento descreve o contrato HTTP e o esquema de dados entregues na **Fase 3**.
A API gerencia **configurações persistidas**, **indicadores reais** e **execuções reais**
contra o 9Router — sempre pelo backend.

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
  "version": "0.3.0",
  "environment": "development",
  "demo_mode": false,
  "phase": "3 - Execucao",
  "dependencies": {
    "database": "ok",
    "model_providers": "configured",
    "orchestrator": "not_configured"
  }
}
```

- `status`: `ok` ou `degraded` (quando o banco falha).
- `dependencies.model_providers`: `configured` quando existe credencial do 9Router,
  `not_configured` caso contrário. Não significa que o serviço respondeu — quem verifica
  conexão de verdade é `GET /api/integrations/9router/status`.
- `dependencies.orchestrator` permanece `not_configured` até as fases seguintes.

---

## 2. Integração com o 9Router

### `GET /api/integrations/9router/status`

Faz **verificação real** de conexão: chama `GET /v1/models` no 9Router e mede a latência.
A chave **nunca** aparece na resposta — nem completa, nem parcialmente.

**Resposta 200**

```json
{
  "base_url": "http://127.0.0.1:20128/v1",
  "allow_remote": false,
  "key_configured": true,
  "key_source": "credential_manager",
  "storage_backend": "Windows Credential Manager",
  "can_store_key": true,
  "connected": true,
  "latency_ms": 793,
  "model_count": 424,
  "error_code": null,
  "error_message": null
}
```

| Campo | Significado |
| --- | --- |
| `base_url` | Endereço efetivo (salvo ou padrão `http://127.0.0.1:20128/v1`) |
| `allow_remote` | `true` quando endereços fora do loopback são aceitos |
| `key_configured` | Se existe credencial — **nunca o valor** |
| `key_source` | `credential_manager`, `environment` ou `none` |
| `storage_backend` | Backend do `keyring` em uso (ex.: `Windows Credential Manager`) |
| `can_store_key` | Se o backend consegue gravar a chave com segurança |
| `connected` | `true` apenas quando o 9Router respondeu |
| `latency_ms` | Tempo da última verificação de conexão |
| `model_count` | Modelos retornados pelo 9Router; `null` se não verificado |
| `error_code` / `error_message` | Erro **sanitizado**; `null` quando tudo certo |

Códigos de erro possíveis: `ninerouter_not_configured`, `ninerouter_unavailable`,
`ninerouter_timeout`, `ninerouter_auth_failed`, `ninerouter_rejected`,
`ninerouter_invalid_response`, `ninerouter_error`.

### `PUT /api/integrations/9router/config`

Salva endereço, permissão de acesso remoto e credencial. A chave é gravada no Windows
Credential Manager (ou lida de `NINEROUTER_API_KEY`); a resposta nunca a devolve.

**Corpo**

```json
{
  "base_url": "http://127.0.0.1:20128/v1",
  "allow_remote": false,
  "api_key": "opcional-nova-chave",
  "clear_api_key": false
}
```

- `base_url`: obrigatório. Deve começar por `http://` ou `https://` e não pode conter
  credenciais embutidas, query string ou fragmento. Sem barra final, o caminho padrão é `/v1`.
- `allow_remote`: padrão `false`. Com `false`, apenas `127.0.0.1`, `localhost` e `::1` são
  aceitos; endereços remotos devolvem `422 validation_error`.
- `api_key`: opcional. Ausente ou vazia, a credencial existente é mantida.
- `clear_api_key`: quando `true`, a credencial é removida do armazenamento seguro.

**Resposta 200** com o mesmo formato do status. Registra `integration.updated` em
`activity_events`.

### `POST /api/integrations/9router/test`

Executa o mesmo teste de conexão e devolve apenas o resultado, sem repetir a configuração.

**Resposta 200**

```json
{
  "ok": true,
  "latency_ms": 21,
  "model_count": 424,
  "error_code": null,
  "error_message": null
}
```

---

## 3. Catálogo de modelos

O catálogo vem de `GET /v1/models` do 9Router. O banco local é **apenas cache**, com TTL de
**5 minutos**.

### `GET /api/models`

| Query | Tipo | Descrição |
| --- | --- | --- |
| `q` | texto (máx. 120) | busca por id do modelo ou provedor |
| `provider` | texto (máx. 80) | filtro exato por `owned_by` |
| `refresh` | booleano | força a atualização ignorando o TTL |

**Resposta 200**

```json
{
  "models": [
    {
      "id": "arsenal",
      "owned_by": "combo",
      "is_combo": true,
      "context_length": 128000,
      "max_completion_tokens": null,
      "capabilities": { "tools": true }
    }
  ],
  "total": 1,
  "fetched_at": "2026-11-12T03:59:31.929919Z",
  "stale": false,
  "error_message": null
}
```

- `is_combo`: `true` quando `owned_by` é `combo` — no catálogo real, `arsenal` é o combo.
- `stale`: `true` quando o 9Router falhou e a resposta vem do cache existente; nesse caso
  `error_message` traz o motivo sanitizado.
- Sem cache e com o 9Router indisponível, o erro é propagado (`503`/`504`).

### `POST /api/models/refresh`

Força a releitura do catálogo e devolve o mesmo formato. Útil quando se quer o estado real
sem esperar o TTL.

---

## 4. Execuções

### `POST /api/executions`

Executa uma tarefa de forma **síncrona**: o backend chama o 9Router uma única vez e espera a
resposta.

**Corpo**

```json
{
  "agent_id": 1,
  "project_id": null,
  "prompt": "Responda exatamente: OK",
  "model": "arsenal"
}
```

- `agent_id`: obrigatório, precisa existir.
- `project_id`: opcional, precisa existir se enviado.
- `prompt`: obrigatório, 1–8000 caracteres.
- `model`: opcional. Em branco, usa o `preferred_model` do agente; se o agente também não
  tiver, a validação falha com `422`.

**Resposta 201** com a execução. O status HTTP é `201` mesmo quando a execução terminou como
`failed` ou `timeout` — o resultado da chamada está no corpo, não no código HTTP. Erros de
validação continuam `422`.

```json
{
  "id": 1,
  "agent_id": 1,
  "project_id": null,
  "agent_name": "Validador",
  "project_name": null,
  "status": "succeeded",
  "model_requested": "arsenal",
  "model_resolved": "minimax-m3.1-flash-free",
  "prompt": "Responda exatamente: OK",
  "response_text": "OK",
  "error_code": null,
  "error_message": null,
  "prompt_tokens": 1077,
  "completion_tokens": 54,
  "total_tokens": 1131,
  "latency_ms": 1118,
  "started_at": "2026-11-12T03:59:47.906319Z",
  "finished_at": "2026-11-12T03:59:49.024319Z",
  "created_at": "2026-11-12T03:59:47.906319Z",
  "updated_at": "2026-11-12T03:59:49.024319Z"
}
```

- `model_requested`: o que o Nexus pediu.
- `model_resolved`: o que o 9Router devolveu. **Podem ser diferentes** — quem decide o
  fallback é o 9Router; o Nexus não reimplementa essa lógica.
- `status`: `running`, `succeeded`, `failed` ou `timeout`.
- `error_code` / `error_message`: erro **sanitizado** do provedor, nunca a resposta crua.

### `GET /api/executions`

| Query | Tipo | Descrição |
| --- | --- | --- |
| `agent_id` | inteiro (> 0) | filtro por agente |
| `status` | enum | `running`, `succeeded`, `failed`, `timeout` |
| `limit` | inteiro (1–200) | padrão `50` |

**Resposta 200** com a lista de execuções, da mais recente para a mais antiga.

### `GET /api/executions/{id}`

Retorna a execução ou `404 not_found`.

---

## 5. Projetos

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

## 6. Agentes

Status permitidos: `active`, `paused`, `configuring`.

Um agente é a **identidade de quem executa**: nome, função, descrição, modelo preferencial
opcional e status. O modelo preferencial é validado contra o catálogo em cache quando há
modelos disponíveis; com o catálogo vazio, o valor é aceito para não acoplar o CRUD ao
9Router.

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
- `preferred_model`: opcional, até 120 caracteres; id de modelo do catálogo do 9Router.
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

## 7. Painel do HQ

### `GET /api/hq/summary`

Agrega contadores reais, as 8 atividades mais recentes e as 5 últimas execuções. Não recebe
parâmetros.

**Resposta 200**

```json
{
  "agents": { "total": 2, "active": 1, "paused": 1, "configuring": 0 },
  "projects": { "total": 3, "active": 2, "completed": 1 },
  "executions": { "total": 3, "succeeded": 2, "failed": 0, "timeout": 1 },
  "recent_activity": [
    {
      "id": 9,
      "kind": "project.created",
      "entity_type": "project",
      "entity_id": 1,
      "message": "Projeto \"Portal 2026\" criado.",
      "created_at": "2026-11-11T12:00:00Z"
    }
  ],
  "recent_executions": [
    {
      "id": 12,
      "agent_name": "Helena",
      "status": "succeeded",
      "model_requested": "arsenal",
      "model_resolved": "deepseek-v4.1-flash-free",
      "created_at": "2026-11-12T10:00:00Z"
    }
  ]
}
```

Com o banco vazio, todos os contadores são `0`, `recent_activity` e `recent_executions` são
`[]`. O frontend mostra estados vazios elaborados em vez de inventar atividade.

---

## 8. Erros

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
| 502 | `ninerouter_error` | o 9Router respondeu com erro ou resposta inválida |
| 503 | `ninerouter_not_configured` | falta credencial do 9Router |
| 503 | `ninerouter_unavailable` | o 9Router não está acessível |
| 503 | `secret_storage_unavailable` | o armazenamento seguro recusou a gravação |
| 504 | `ninerouter_timeout` | o 9Router excedeu o tempo limite |
| 500 | `internal_error` | falha inesperada; sem stack trace ou detalhe interno |

O `details` é opcional e existe apenas em erros de validação.

---

## 9. Persistência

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
| `preferred_model` | texto(120) | padrão vazio; id do catálogo do 9Router |
| `status` | texto(20) | `active`, `paused`, `configuring` |
| `created_at` | data UTC | automático |
| `updated_at` | data UTC | atualizado a cada alteração |

### `integration_settings`

Tabela singleton (uma única linha) com a configuração do 9Router. **Não guarda a chave.**

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | inteiro | fixo em `1` |
| `base_url` | texto(300) | endereço normalizado; padrão `http://127.0.0.1:20128/v1` |
| `allow_remote` | booleano | `false` = somente loopback |
| `created_at` / `updated_at` | data UTC | automáticos |

### `model_catalog`

Cache local do catálogo. TTL de 5 minutos; a fonte da verdade é sempre o 9Router.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | inteiro | chave primária |
| `model_id` | texto(200) | id do modelo no 9Router, único |
| `owned_by` | texto(80) | provedor informado pelo 9Router (`combo`, `Kilo`, `gemini`…) |
| `is_combo` | booleano | `true` quando `owned_by == "combo"` |
| `context_length` | inteiro opcional | janela de contexto |
| `max_completion_tokens` | inteiro opcional | limite de saída |
| `capabilities_json` | texto opcional | capacidades serializadas em JSON |
| `fetched_at` | data UTC | momento da leitura; base do TTL |

### `executions`

Registro de cada tarefa enviada ao 9Router.

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | inteiro | chave primária |
| `agent_id` | inteiro opcional | `ON DELETE SET NULL` — o histórico sobrevive à exclusão |
| `project_id` | inteiro opcional | `ON DELETE SET NULL` |
| `agent_name` | texto(120) | snapshot do nome no momento da execução |
| `project_name` | texto(120) opcional | snapshot do nome do projeto |
| `status` | texto(20) | `running`, `succeeded`, `failed`, `timeout` |
| `model_requested` | texto(200) | modelo pedido pelo Nexus |
| `model_resolved` | texto(200) opcional | modelo devolvido pelo 9Router |
| `prompt` | texto | tarefa enviada |
| `response_text` | texto opcional | resposta recebida |
| `error_code` | texto(80) opcional | código sanitizado do erro |
| `error_message` | texto(500) opcional | mensagem sanitizada |
| `prompt_tokens` / `completion_tokens` / `total_tokens` | inteiro opcional | uso informado pelo 9Router |
| `latency_ms` | inteiro opcional | duração da chamada |
| `started_at` / `finished_at` | data UTC | início e fim |
| `created_at` / `updated_at` | data UTC | automáticos |

O snapshot de `agent_name` e `project_name` existe para que o histórico continue legível
mesmo depois de uma exclusão.

### `activity_events`

| Coluna | Tipo | Regras |
| --- | --- | --- |
| `id` | inteiro | chave primária |
| `kind` | texto(40) | `project.created`, `project.updated`, `project.deleted`, `agent.created`, `agent.updated`, `agent.deleted`, `integration.updated`, `execution.succeeded`, `execution.failed`, `execution.timeout` |
| `entity_type` | texto(20) | `project`, `agent`, `integration` ou `execution` |
| `entity_id` | inteiro opcional | referência lógica; sem FK para preservar histórico |
| `message` | texto(300) | frase exibida no HQ |
| `created_at` | data UTC | ordenação da atividade recente |

A atividade é gravada **na mesma transação** da operação de CRUD. Se a operação falha,
nada é registrado. Excluir um recurso não apaga seu histórico.

### `alembic_version`

Controla a revisão aplicada. Cadeia de migrações:

| Revisão | Nome |
| --- | --- |
| `02186767c054` | esquema inicial (`projects`, `agents`, `activity_events`) |
| `68bddf307d51` | `integration_settings` |
| `543f4972e0e3` | `model_catalog` |
| `99b28d91c1bf` | `executions` |

---

## 10. Camadas e responsabilidades

```
api (HTTP) → services (regras) → repositories (SQL) → models (ORM) → SQLite
                                                        ↓
                                       services/ninerouter.py → 9Router (HTTP)
```

- `app/api`: rotas, dependências e tradução de exceções de domínio.
- `app/services`: unicidade, transações, registro de atividade, catálogo e execução.
- `app/repositories`: única camada que monta consultas.
- `app/models`: tabelas SQLAlchemy.
- `app/schemas`: contratos Pydantic.
- `app/db`: engine, sessão, `UTCDateTime` e execução de migrações.
- `app/core/secrets.py`: acesso ao armazenamento seguro da credencial.

Nenhuma consulta SQL é concatenada com entrada do usuário: os filtros usam parâmetros do
SQLAlchemy.

---

## 11. Frontend

- Cliente único em `frontend/src/lib/api.ts` (`projectsApi`, `agentsApi`, `hqApi`,
  `systemApi`, `integrationApi`, `modelsApi`, `executionsApi`) com `ApiError` padronizado.
- Contratos espelhados em `frontend/src/types/api.ts`.
- `useApiQuery` centraliza carregamento, erro e recarga.
- `VITE_API_BASE_URL` define a base da API; padrão `http://127.0.0.1:8000`.
- Nenhum segredo no bundle: variáveis `VITE_` são públicas por definição.

---

## 12. Segurança

- Servidor vinculado a `127.0.0.1` por padrão.
- CORS restrito a `http://localhost:5173` e `http://127.0.0.1:5173`
  (configurável por `NEXUS_CORS_ORIGINS`).
- A chave do 9Router fica no Windows Credential Manager ou em `NINEROUTER_API_KEY`; nunca no
  SQLite, nunca na resposta da API, nunca no bundle do frontend.
- Endereços fora do loopback exigem `allow_remote` explícito.
- Erros 500 não expõem detalhes internos; erros do 9Router são sanitizados.
- Operações destrutivas exigem confirmação na interface.
- `.env`, `data/` e arquivos `*.db` não são versionados.

---

## 13. Testes e validação

- Backend: `pytest` cobre CRUD, validações, duplicidade, filtros, atividade, saúde,
  migrações, cliente do 9Router (com transporte simulado), integração, catálogo e execuções.
- Frontend: `vitest` cobre cliente HTTP, projetos, agentes, HQ, Models e Executions.
- Validação E2E com o 9Router real: status, catálogo com 424 modelos e execução real.
- Comandos em `AGENTS.md` e no `README.md`.
