# 07 — Roadmap de desenvolvimento

O projeto avança em fases pequenas, cada uma com entregável verificável. Uma fase só começa
quando a anterior está validada.

## Fase 1 — Fundação ✅ (concluída)

**Objetivo:** estrutura, documentação e identidade visual.

- [x] Repositório em `D:\MultiIA\nexus-office` com Git na branch `main`.
- [x] Estrutura `frontend/`, `backend/`, `docs/`, `scripts/`.
- [x] `.gitignore`, `.env.example` e README.
- [x] Documentação inicial: visão geral, arquitetura, módulos, comunicação, modelos,
      segurança, roadmap.
- [x] Protótipo do **Nexus HQ** (sidebar, boas-vindas, indicadores, atividades, provedores).
- [x] Telas iniciais dos demais módulos com estados vazios elaborados.
- [x] Esqueleto de API com endpoint de saúde.
- [x] Build, verificação de tipos e revisão de segurança.
- [x] Repositório privado no GitHub.

**Fora de escopo (proposital):** qualquer integração real, execução, banco em uso.

---

## Fase 2 — Persistência e dados reais ✅ (concluída)

**Objetivo:** transformar o protótipo em aplicação funcional com banco local, API integrada e
CRUD real de projetos e agentes.

- [x] SQLite local em `data/nexus.db`, criado automaticamente no startup.
- [x] SQLAlchemy 2.x com camada de repositórios e migrações Alembic versionadas.
- [x] Modelos `projects`, `agents` e `activity_events`, datas em UTC.
- [x] CRUD de **projetos**: listar, criar, detalhar, editar e excluir com confirmação.
- [x] CRUD de **agentes** como configuração persistida (sem execução).
- [x] Busca textual e filtro por status nas duas listas.
- [x] Validação no backend, unicidade de nome e erros padronizados.
- [x] Nexus HQ com contadores e atividade real, sem dados inventados.
- [x] Cliente HTTP centralizado no frontend, tipagem, loading, erro, vazio e toasts.
- [x] Settings consumindo o health real da API.
- [x] Testes de backend (18) e frontend (20), typecheck, build e validação E2E.
- [x] Documentação atualizada, incluindo este roadmap e o documento de API.

**Fora de escopo (proposital):** execução de agentes, catálogo funcional de modelos,
orquestração, workflows visuais, memória e sistema de permissões. O catálogo de modelos foi
replanejado para a Fase 3, pois exige integração real com provedores.

**Critério de saída atendido:** o HQ mostra dados reais do banco; projetos e agentes são
gerenciados de ponta a ponta pela interface; testes automatizados cobrem os fluxos principais.

---

## Fase 3 — Primeiro agente funcional e catálogo de modelos

**Objetivo:** executar uma tarefa simples com aprovação e ler provedores de verdade.

- Catálogo **Nexus Models** com leitura real do 9Router e do Ollama via API.
- Verificação de saúde (online/offline) sem simulação.
- Integração LangGraph com grafo mínimo (1 agente, 1 etapa).
- Contrato de mensagens e estado compartilhado.
- Execução de completion real (local e nuvem).
- Medição de tokens e custo por chamada.
- Registro de execução e orçamento por tarefa.
- Aprovação humana antes de qualquer escrita.

**Critério de saída:** uma tarefa real é executada, auditada e aprovada pelo diretor; o
catálogo de modelos reflete o estado verdadeiro dos provedores.

---

## Fase 4 — Workflows visuais

**Objetivo:** desenhar e rodar fluxos simples.

- Editor React Flow (nós, arestas, validação).
- Persistência de definições de fluxo.
- Execução sequencial e condicional.
- Visualização de execução e falhas.

**Critério de saída:** fluxo de duas etapas criado na interface executa corretamente.

---

## Fase 5 — Colaboração e memória

**Objetivo:** supervisor + especialistas com memória.

- Delegação supervisor → especialistas.
- Memória de curto e longo prazo, com escopo e busca.
- Política de roteamento de modelos com fallback.
- Painel de custo e economia.

**Critério de saída:** tarefa decomposta entre dois agentes, com contexto compartilhado.

---

## Fase 6 — Automação externa

**Objetivo:** integrar com o mundo.

- Integração n8n (webhooks autenticados).
- Mecanismos próprios de automação.
- Permissões por ferramenta e auditoria completa.
- Aprovações para efeitos externos.

**Critério de saída:** automação externa disparada com escopo mínimo e registro auditável.

---

## Backlog contínuo

- Acessibilidade (teclado, contraste, leitores de tela).
- Ampliação contínua dos testes automatizados.
- Tarefas e prazos dentro de projetos.
- Empacotamento para uso diário (atalho, serviço local).
- Exportação/importação de configuração.
- Migração de SQLite para PostgreSQL, se necessário.

## Regras de avanço

1. Nenhuma fase começa sem build e testes da anterior passando.
2. Nenhum recurso é exibido como funcional antes de estar funcional.
3. Toda fase atualiza a documentação e o README.
4. Toda fase termina com revisão de segurança.
