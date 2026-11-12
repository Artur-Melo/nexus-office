# 02 — Arquitetura

## Visão em camadas

```
┌──────────────────────────────────────────────────────────────┐
│  Frontend (React + TypeScript + Vite)                        │
│  Nexus HQ · Agents · Executions · Models · Projects          │
│  pages → components · lib/api.ts (único cliente HTTP)        │
└───────────────┬──────────────────────────────────────────────┘
                │ HTTP/JSON em 127.0.0.1
┌───────────────▼──────────────────────────────────────────────┐
│  Backend (Python + FastAPI)                                   │
│  api (HTTP) → services (regras) → repositories (SQL)          │
│  → models (SQLAlchemy) → SQLite                               │
│  services/ninerouter.py → cliente HTTP do 9Router             │
│  core/secrets.py → Windows Credential Manager                 │
└───────┬──────────────────────────────────────────────────────┘
        │ (Fase 3 — somente 9Router, sempre pelo backend)
┌───────▼──────┐   ┌────────────────┐   ┌──────────────────────┐
│ 9Router      │   │ Ollama         │   │ n8n / LangGraph      │
│ modelos na   │   │ fora da Fase 3 │   │ fases futuras        │
│ nuvem        │   │                │   │                      │
└──────────────┘   └────────────────┘   └──────────────────────┘
```

A Fase 3 ativa o caminho **frontend → API → serviços → 9Router** e mantém
**API → serviços → repositórios → SQLite** para o histórico. Ollama, n8n e LangGraph
continuam como intenção de fases futuras.

## Frontend

**Stack:** React 19, TypeScript, Vite. Testes com Vitest, Testing Library e jsdom.

**Por quê:** React é o ecossistema mais maduro para interfaces ricas e tem integração direta
com **React Flow**, necessário ao editor visual de workflows. TypeScript evita uma classe
inteira de erros em estruturas de dados complexas. Vite oferece início rápido e build otimizado.

**Decisões:**

- **CSS próprio com design tokens** em vez de framework de UI. Motivo: controle total da
  identidade visual (grafite, azul, violeta) e zero dependências supérfluas.
- **Roteador por hash próprio** em `src/lib/router.ts` em vez de `react-router-dom`. Motivo:
  as telas atuais não exigem rotas aninhadas nem parâmetros. A troca futura é localizada.
- **Ícones em SVG inline** em vez de biblioteca de ícones. Motivo: consistência visual e
  nenhum pacote extra.
- **Cliente HTTP centralizado** em `src/lib/api.ts`: monta URLs, envia JSON, normaliza erros
  em `ApiError` e expõe `projectsApi`, `agentsApi`, `hqApi`, `systemApi`, `integrationApi`,
  `modelsApi` e `executionsApi`.
- **Hook `useApiQuery`** em vez de biblioteca de cache. Motivo: a Fase 3 precisa apenas de
  carregamento, erro e recarga; cache global seria complexidade sem retorno agora.
- **Filtro de catálogo no cliente.** A lista inteira vem de `GET /api/models` e a busca por
  texto e por provedor é aplicada no frontend: o catálogo real tem 424 modelos e round-trips
  a cada tecla seriam desperdício.
- **Modelo do agente como `Select`**, com opção vazia e uma opção extra para o valor atual
  quando ele não está no catálogo — assim a edição nunca perde um dado válido.
- **Sem regra de negócio no frontend.** A validação local cobre apenas UX (campos obrigatórios,
  limites de tamanho). A API é a autoridade e devolve erros por campo.
- **Sem dados fictícios.** O antigo módulo `src/data/demo.ts` foi removido; estados vazios
  são explícitos e a atividade exibida vem do banco.
- **Nenhum segredo no frontend.** A chave do 9Router é enviada apenas no momento da gravação
  e nunca é lida de volta.

**Organização:**

```
frontend/src/
├── components/   # apresentação reutilizável (layout, UI, modal, formulários, toasts)
├── config/       # navegação e referências de provedores
├── hooks/        # useApiQuery e debounce de busca
├── lib/          # cliente HTTP, formatação, roteador, erros de formulário
├── pages/        # uma página por módulo + testes de fluxo
├── styles/       # tokens e estilos globais
├── test/         # setup do Vitest/Testing Library
└── types/        # contratos TypeScript espelhando a API
```

Regra: **páginas compõem, componentes apresentam, `lib` não conhece React**. Isso mantém a
lógica testável e a UI substituível.

## Backend

**Stack:** Python 3.11+, FastAPI, Uvicorn, SQLAlchemy 2.x, Alembic, Pydantic 2, httpx, keyring.

**Por quê:** FastAPI oferece validação de dados, documentação automática (OpenAPI/Swagger) e
suporte nativo a operações assíncronas — importante quando agentes aguardarem respostas de
modelos. A linguagem é a mesma de LangGraph, o que evita uma ponte entre linguagens.

**Decisões da Fase 3:**

- **SQLAlchemy 2.x**: ORM tipado, consultas parametrizadas e separação entre modelos e SQL.
- **Alembic**: migrações versionadas aplicadas automaticamente no startup (`upgrade head`).
  Não usamos `create_all` em produção; os testes criam o esquema em memória.
- **Camadas explícitas**: `api → services → repositories → models`. Rotas não montam SQL;
  serviços não conhecem HTTP; repositórios são a única camada com consultas.
- **Exceções de domínio** (`NotFoundError`, `ConflictError`, `ValidationError`) traduzidas
  para respostas HTTP em `app/api/errors.py`.
- **Formato único de erro**: `{"error": {"code", "message", "details?"}}`. Erros 500 não
  expõem stack trace nem detalhes internos.
- **Atividade real**: `activity_events` é gravada na mesma transação da operação de CRUD.
- **Datas em UTC** via `UTCDateTime`, já que SQLite não armazena fuso horário.
- **Um único cliente HTTP para o 9Router** (`app/services/ninerouter.py`), com Bearer,
  timeout e erros normalizados (`ninerouter_timeout`, `ninerouter_unavailable`,
  `ninerouter_auth_failed`, `ninerouter_rejected`, `ninerouter_invalid_response`).
- **Chave fora do banco**: `app/core/secrets.py` usa o `keyring` (`WinVaultKeyring` no
  Windows) e só recorre a `NINEROUTER_API_KEY` quando o armazenamento seguro não está
  disponível. O SQLite nunca guarda segredos.
- **URL e chave resolvidas por requisição**: o cliente aceita *providers* que são consultados
  a cada chamada. Assim, salvar a configuração passa a valer na chamada seguinte, sem
  reiniciar a API.
- **Sem fallback próprio**: o Nexus envia o modelo pedido e registra o modelo devolvido. O
  roteamento é responsabilidade exclusiva do 9Router.
- **Estado `running` persistido antes da chamada externa**: se o processo cair no meio, o
  registro não some.

**Organização:**

```
backend/app/
├── main.py          # aplicação, CORS, lifespan e registro de rotas
├── core/            # configuração, segredos e exceções de domínio
├── api/             # rotas HTTP, dependências e tratamento padronizado de erros
├── db/              # engine, sessão, tipos UTC e execução de migrações
├── models/          # tabelas SQLAlchemy
├── repositories/    # consultas SQL
├── schemas/         # contratos Pydantic
└── services/        # regras de negócio, 9Router, catálogo e execuções
```

## Modelo de dados

### `projects`

| Coluna | Tipo | Observação |
| --- | --- | --- |
| `id` | inteiro | chave primária |
| `name` | texto (120) | único, sem diferenciar maiúsculas na regra de negócio |
| `description` | texto | padrão vazio |
| `status` | texto (20) | `planning`, `active`, `on_hold`, `completed` |
| `created_at` / `updated_at` | data UTC | automáticos |

### `agents`

| Coluna | Tipo | Observação |
| --- | --- | --- |
| `id` | inteiro | chave primária |
| `name` | texto (120) | único |
| `role` | texto (80) | função ou especialidade obrigatória |
| `description` | texto | padrão vazio |
| `preferred_model` | texto (120) | opcional; id do catálogo do 9Router |
| `status` | texto (20) | `active`, `paused`, `configuring` |
| `created_at` / `updated_at` | data UTC | automáticos |

### `integration_settings`

| Coluna | Tipo | Observação |
| --- | --- | --- |
| `id` | inteiro | singleton fixo em `1` |
| `base_url` | texto (300) | endereço normalizado do 9Router |
| `allow_remote` | booleano | `false` = somente loopback |
| `created_at` / `updated_at` | data UTC | automáticos |

### `model_catalog`

| Coluna | Tipo | Observação |
| --- | --- | --- |
| `id` | inteiro | chave primária |
| `model_id` | texto (200) | id do modelo no 9Router, único |
| `owned_by` | texto (80) | provedor (`combo`, `Kilo`, `gemini`…) |
| `is_combo` | booleano | `true` quando `owned_by == "combo"` |
| `context_length` | inteiro opcional | janela de contexto |
| `max_completion_tokens` | inteiro opcional | limite de saída |
| `capabilities_json` | texto opcional | capacidades em JSON |
| `fetched_at` | data UTC | base do TTL de 5 minutos |

### `executions`

| Coluna | Tipo | Observação |
| --- | --- | --- |
| `id` | inteiro | chave primária |
| `agent_id` / `project_id` | inteiro opcional | `ON DELETE SET NULL` |
| `agent_name` / `project_name` | texto | snapshot para preservar o histórico |
| `status` | texto (20) | `running`, `succeeded`, `failed`, `timeout` |
| `model_requested` / `model_resolved` | texto | pedido e devolvido, guardados separados |
| `prompt` / `response_text` | texto | tarefa enviada e resposta recebida |
| `error_code` / `error_message` | texto opcional | erro sanitizado |
| `prompt_tokens` / `completion_tokens` / `total_tokens` | inteiro opcional | uso informado pelo 9Router |
| `latency_ms` | inteiro opcional | duração da chamada |
| `started_at` / `finished_at` | data UTC | início e fim |
| `created_at` / `updated_at` | data UTC | automáticos |

### `activity_events`

| Coluna | Tipo | Observação |
| --- | --- | --- |
| `id` | inteiro | chave primária |
| `kind` | texto (40) | ex.: `project.created`, `execution.succeeded` |
| `entity_type` | texto (20) | `project`, `agent`, `integration` ou `execution` |
| `entity_id` | inteiro opcional | referência lógica, sem FK |
| `message` | texto (300) | frase exibida no HQ |
| `created_at` | data UTC | ordenação da atividade recente |

O esquema inicial está versionado em `backend/alembic/versions/02186767c054_initial_schema.py`;
as tabelas da Fase 3 estão em `68bddf307d51`, `543f4972e0e3` e `99b28d91c1bf`.

## Contratos da API

- Base local: `http://127.0.0.1:8000`.
- Rotas sob `/api`.
- Contratos de entrada/saída em Pydantic (`app/schemas`).
- Frontend espelha os contratos em `frontend/src/types/api.ts`.
- Erros: `{"error": {"code", "message", "details?"}}`.
- Datas serializadas em ISO 8601 com UTC.

Detalhamento completo em [08 — API e persistência](08-api-e-persistencia.md).

## Orquestração (futuro)

**LangGraph** foi escolhido em vez de uma solução ad hoc porque modela agentes como um
**grafo de estados**: nós são etapas/agentes, arestas são transições, e o estado compartilhado
é explícito. Isso combina com o editor visual (React Flow desenha exatamente esse grafo) e
torna o comportamento auditável.

O fluxo previsto:

1. Usuário cria uma tarefa no Nexus Projects.
2. Um **supervisor** decompõe a tarefa e delega a agentes especializados.
3. Cada agente recebe contexto mínimo necessário (não o histórico inteiro).
4. Resultados consolidam-se em um estado compartilhado.
5. Usuário aprova, ajusta ou rejeita antes de qualquer efeito externo.

Nada disso está implementado na Fase 3.

## Persistência

SQLite inicialmente: zero instalação, arquivo único, ideal para uso pessoal local.

Para permitir migração futura (PostgreSQL), a regra é: **nenhuma consulta SQL fora da camada
`repositories/`**. Serviços conversam com repositórios, não com o banco. Assim, trocar o motor
significa reescrever apenas essa camada.

O arquivo fica em `data/nexus.db` e é ignorado pelo Git. Caminhos relativos de
`NEXUS_DATABASE_URL` são resolvidos a partir da raiz do projeto.

## Comunicação frontend ↔ backend

- HTTP/JSON em `http://127.0.0.1:8000`.
- CORS restrito às origens `http://localhost:5173` e `http://127.0.0.1:5173`.
- Nenhuma credencial no frontend: chaves de provedores permanecem no backend.
- Feedback de sucesso e falha por toasts; carregamento, erro e vazio tratados em cada tela.

## Comunicação backend ↔ 9Router

- Somente o backend fala com o 9Router, por `http://127.0.0.1:20128/v1` por padrão.
- Endereços fora do loopback exigem `allow_remote` explícito na configuração.
- A chave viaja apenas no header `Authorization` e nunca é registrada em log.
- Timeouts, erros HTTP e respostas inesperadas viram erros de domínio sanitizados.

## Limites da Fase 3

A Fase 3 entrega **integração real com o 9Router, catálogo real, execução síncrona com
histórico e painel HQ**. Não há orquestração entre agentes, workflow visual, memória
compartilhada, aprovação humana, streaming, retry ou fallback próprio — o fallback continua
sendo do 9Router. Esses itens pertencem às fases seguintes.
