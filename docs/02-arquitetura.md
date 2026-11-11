# 02 — Arquitetura planejada

## Visão em camadas

```
┌──────────────────────────────────────────────────────────────┐
│  Frontend (React + TypeScript + Vite)                        │
│  Nexus HQ · Agents · Workflows · Models · Projects · Memory  │
└───────────────┬──────────────────────────────────────────────┘
                │ HTTP/JSON (localhost)
┌───────────────▼──────────────────────────────────────────────┐
│  Backend (Python + FastAPI)                                   │
│  API · Serviços · Orquestração (LangGraph) · Persistência     │
└───────┬───────────────────┬───────────────────┬──────────────┘
        │                   │                   │
┌───────▼──────┐   ┌────────▼───────┐   ┌───────▼──────────────┐
│ 9Router      │   │ Ollama         │   │ n8n                  │
│ modelos na   │   │ modelos locais │   │ automações externas  │
│ nuvem        │   │                │   │                      │
└──────────────┘   └────────────────┘   └──────────────────────┘
        │                   │                   │
        └───────────────────┴───────────────────┘
                            │
                   ┌────────▼────────┐
                   │ SQLite (local)  │
                   └─────────────────┘
```

## Frontend

**Stack:** React, TypeScript, Vite.

**Por quê:** React é o ecossistema mais maduro para interfaces ricas e tem integração direta
com **React Flow**, necessário ao editor visual de workflows. TypeScript evita uma classe
inteira de erros em estruturas de dados complexas (agentes, nós, arestas). Vite oferece
início rápido e build otimizado sem configuração excessiva.

**Decisões da Fase 1:**

- **CSS próprio com design tokens** em vez de framework de UI. Motivo: controle total da
  identidade visual (grafite, azul, violeta) e zero dependências supérfluas. Se o projeto
  crescer, é possível migrar para Tailwind sem reescrever a lógica.
- **Roteador por hash próprio** (~20 linhas) em vez de `react-router-dom`. Motivo: nesta
  fase são sete telas estáticas; um roteador completo seria dependência sem retorno. A troca
  futura é localizada em `src/lib/router.tsx`.
- **Ícones em SVG inline** em vez de biblioteca de ícones. Motivo: consistência garantida e
  nenhum pacote extra.
- **Nenhum cliente HTTP na Fase 1.** O frontend não chama a API porque não há dados reais.
  O endereço da API já está previsto em `VITE_API_BASE_URL`.

**Organização:**

```
frontend/src/
├── components/   # apresentação reutilizável (layout, UI, ícones)
├── config/       # navegação e metadados dos módulos
├── data/         # dados de demonstração, isolados e rotulados
├── lib/          # utilitários sem dependência de UI
├── pages/        # uma página por módulo
└── styles/       # tokens e estilos globais
```

Regra: **páginas compõem, componentes apresentam, `lib` não conhece React**. Isso mantém a
lógica testável e a UI substituível.

## Backend

**Stack:** Python, FastAPI, Uvicorn.

**Por quê:** FastAPI oferece validação de dados, documentação automática (OpenAPI/Swagger) e
suporte nativo a operações assíncronas — importante quando agentes aguardam respostas de
modelos. A linguagem é a mesma de LangGraph, o que evita uma ponte entre linguagens na
orquestração.

**Decisões da Fase 1:**

- Estrutura em camadas `api → services → (db | providers)` preparada, com apenas a camada
  `api` ativa. Serviços e provedores entram nas próximas fases.
- Configuração por variáveis de ambiente, com valores seguros por padrão (`127.0.0.1`).
- Sem ORM e sem banco nesta fase: incluir SQLAlchemy agora seria peso sem uso.
- CORS restrito às origens do frontend local.

**Organização:**

```
backend/app/
├── main.py        # criação da aplicação, CORS, registro de rotas
├── core/          # configuração e utilitários transversais
├── api/           # rotas HTTP versionáveis
└── db/            # ponto de extensão para persistência (SQLite)
```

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

## Persistência (futuro)

SQLite inicialmente: zero instalação, arquivo único, ideal para uso pessoal local.

Para permitir migração futura (PostgreSQL), a regra é: **nenhuma consulta SQL fora da camada
`db/`**. Serviços conversam com repositórios, não com o banco. Assim, trocar o motor significa
reescrever apenas essa camada.

Arquivos de banco ficam em `data/` e são ignorados pelo Git.

## Comunicação frontend ↔ backend

- HTTP/JSON em `http://127.0.0.1:8000`.
- Rotas versionadas sob `/api`.
- Contratos tipados no frontend (interfaces TypeScript) espelhando os modelos do backend.
- Erros padronizados (`status`, `code`, `message`).
- Nenhuma credencial no frontend: chaves de provedores permanecem no backend.

## Limites desta fase

A Fase 1 entrega **estrutura, documentação e interface**. Nenhum componente da arquitetura
acima está conectado. As caixas pontilhadas do diagrama mental são intenção, não estado atual.
