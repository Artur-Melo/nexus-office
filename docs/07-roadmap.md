# 07 — Roadmap de desenvolvimento

O projeto avança em fases pequenas, cada uma com entregável verificável. Uma fase só começa
quando a anterior está validada.

## Fase 1 — Fundação ✅ (concluída)

**Objetivo:** estrutura, documentação e identidade visual.

- [x] Repositório em `D:\MultiIA\nexus-office` com Git na branch `main`.
- [x] Estrutura `frontend/`, `backend/`, `docs/`, `scripts/`.
- [x] `.gitignore`, `.env.example` e README.
- [x] Documentação: visão geral, arquitetura, módulos, comunicação, modelos, segurança, roadmap.
- [x] Protótipo do **Nexus HQ** (sidebar, boas-vindas, indicadores, tarefas, atividades,
      provedores, acesso aos módulos).
- [x] Telas iniciais dos demais módulos (estados vazios elaborados).
- [x] Esqueleto de API com endpoint de saúde.
- [x] Build, verificação de tipos e revisão de segurança.
- [x] Repositório privado no GitHub.

**Fora de escopo (proposital):** qualquer integração real, execução, banco em uso.

---

## Fase 2 — Persistência e catálogo de modelos

**Objetivo:** dados reais e leitura honesta dos provedores.

- Banco SQLite com migrações e camada de repositórios.
- CRUD de agentes (sem execução): nome, função, modelo preferido, ferramentas.
- CRUD de projetos e tarefas.
- Nexus Models: listar modelos do 9Router e do Ollama via API.
- Verificação de saúde real (online/offline), sem simulação.
- Medição de tokens e custo por chamada.
- Endpoint `/api/health` conectado ao frontend.

**Critério de saída:** o HQ mostra dados reais do banco; provedores exibem status verdadeiro.

---

## Fase 3 — Primeiro agente funcional

**Objetivo:** executar uma tarefa simples com aprovação.

- Integração LangGraph com grafo mínimo (1 agente, 1 etapa).
- Contrato de mensagens e estado compartilhado.
- Execução de completion real (local e nuvem).
- Registro de execução e orçamento por tarefa.
- Aprovação humana antes de qualquer escrita.

**Critério de saída:** uma tarefa real é executada, auditada e aprovada pelo diretor.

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
- Testes automatizados de frontend e backend.
- Empacotamento para uso diário (atalho, serviço local).
- Exportação/importação de configuração.
- Migração de SQLite para PostgreSQL, se necessário.

## Regras de avanço

1. Nenhuma fase começa sem build e testes da anterior passando.
2. Nenhum recurso é exibido como funcional antes de estar funcional.
3. Toda fase atualiza a documentação e o README.
4. Toda fase termina com revisão de segurança.
