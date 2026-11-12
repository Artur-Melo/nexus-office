# 02 — Arquitetura

## Visão em camadas

```
┌──────────────────────────────────────────────────────────────┐
│  Frontend (React + TypeScript + Vite)                        │
│  Nexus HQ · Agents · Projects · demais módulos               │
│  pages → components · lib/api.ts (único cliente HTTP)        │
└───────────────┬──────────────────────────────────────────────┘
                │ HTTP/JSON em 127.0.0.1
┌───────────────▼──────────────────────────────────────────────┐
│  Backend (Python + FastAPI)                                   │
│  api (HTTP) → services (regras) → repositories (SQL)          │
│  → models (SQLAlchemy) → SQLite                               │
└───────┬──────────────────────────────────────────────────────┘
        │ (fases futuras — nada conectado na Fase 2)
┌───────▼──────┐   ┌────────────────┐   ┌──────────────────────┐
│ 9Router      │   │ Ollama         │   │ n8n / LangGraph      │
│ modelos na   │   │ modelos locais │   │ automação/orquestração│
│ nuvem        │   │                │   │                      │
└──────────────┘   └────────────────┘   └──────────────────────┘
```

A Fase 2 ativa apenas o caminho frontend → API → serviços → repositórios → SQLite.
Provedores e orquestração continuam como intenção de fases futuras.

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
  em `ApiError` e expõe `projectsApi`, `agentsApi`, `hqApi` e `systemApi`.
- **Hook `useApiQuery`** em vez de biblioteca de cache. Motivo: a Fase 2 precisa apenas de
  carregamento, erro e recarga; cache global seria complexidade sem retorno agora.
- **Sem regra de negócio no frontend.** A validação local cobre apenas UX (campos obrigatórios,
  limites de tamanho). A API é a autoridade e devolve erros por campo.
- **Sem dados fictícios.** O antigo módulo `src/data/demo.ts` foi removido; estados vazios
  são explícitos e a atividade exibida vem do banco.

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

**Stack:** Python 3.11+, FastAPI, Uvicorn, SQLAlchemy 2.x, Alembic, Pydantic 2.

**Por quê:** FastAPI oferece validação de dados, documentação automática (OpenAPI/Swagger) e
suporte nativo a operações assíncronas — importante quando agentes aguardarem respostas de
modelos. A linguagem é a mesma de LangGraph, o que evita uma ponte entre linguagens.

**Decisões da Fase 2:**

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

**Organização:**

```
backend/app/
├── main.py          # aplicação, CORS, lifespan e registro de rotas
├── core/            # configuração e exceções de domínio
├── api/             # rotas HTTP + tratamento padronizado de erros
├── db/              # engine, sessão, tipos UTC e execução de migrações
├── models/          # tabelas SQLAlchemy
├── repositories/    # consultas SQL
├── schemas/         # contratos Pydantic
└── services/        # regras de negócio e transações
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
| `preferred_model` | texto (120) | apenas configuração |
| `status` | texto (20) | `active`, `paused`, `configuring` |
| `created_at` / `updated_at` | data UTC | automáticos |

### `activity_events`

| Coluna | Tipo | Observação |
| --- | --- | --- |
| `id` | inteiro | chave primária |
| `kind` | texto (40) | ex.: `project.created` |
| `entity_type` | texto (20) | `project` ou `agent` |
| `entity_id` | inteiro opcional | referência lógica, sem FK |
| `message` | texto (300) | frase exibida no HQ |
| `created_at` | data UTC | ordenação da atividade recente |

O esquema inicial está versionado em `backend/alembic/versions/02186767c054_initial_schema.py`.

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

Nada disso está implementado na Fase 2.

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

## Limites da Fase 2

A Fase 2 entrega **persistência real, CRUD, API integrada e testes**. Nenhum agente é
executado, nenhum modelo é chamado e nenhum provedor externo é acessado. Execução,
orquestração, workflows visuais, memória e permissões pertencem às fases seguintes.
