# 03 — Módulos e responsabilidades

O Nexus Office é dividido em sete módulos. Cada um tem **uma responsabilidade principal**,
um conjunto de telas e um contrato claro com os demais. Essa separação evita que o projeto se
transforme em um monólito difícil de evoluir.

> **Estado atual:** Fase 2 concluída. **Nexus HQ**, **Nexus Projects**, **Nexus Agents** e
> **Settings** já operam com dados reais da API local. **Nexus Models**, **Nexus Workflows** e
> **Nexus Memory** continuam como telas informativas, reservadas para as próximas fases.

---

## 1. Nexus HQ

**Responsabilidade:** ser o painel de controle do diretor.

**Implementado na Fase 2:**

- Total de agentes, agentes ativos, total de projetos e projetos em andamento — todos lidos do
  banco via `GET /api/hq/summary`.
- Lista dos projetos com status `active`, consultada em `GET /api/projects?status=active`.
- Atividade recente real (`activity_events`), gerada por criação, edição e exclusão de
  projetos e agentes.
- Estados vazios elaborados quando não há projetos ou atividade.
- Referência aos provedores de modelos com status **“não configurado”**, sem simular conexão.

**O que não faz:** não cadastra agentes, não edita projetos, não executa tarefas. É
**somente leitura** — agrega e apresenta. As ações acontecem nos módulos específicos.

**Importante:** nenhuma atividade é inventada. Se o banco está vazio, o painel mostra zero e
explica o próximo passo.

---

## 2. Nexus Agents

**Responsabilidade:** gerenciar o quadro de agentes de IA.

**Implementado na Fase 2:**

- CRUD completo como **configuração persistida**: nome, função/especialidade, descrição,
  modelo preferencial e status (`active`, `paused`, `configuring`).
- Listagem com busca textual e filtro por status.
- Detalhes em modal, edição e exclusão com confirmação.
- Unicidade de nome garantida no serviço e no banco.
- Cada operação registra um evento real de atividade.

**O que não faz:** **não executa agentes**, não chama modelos, não acessa ferramentas e não
atribui tarefas. O campo “modelo preferencial” é apenas uma referência textual para fases
futuras.

**Relações futuras:** consumirá modelos do **Nexus Models**, executará tarefas do
**Nexus Projects** e participará de fluxos do **Nexus Workflows**.

---

## 3. Nexus Workflows

**Responsabilidade:** construir e operar automações visuais.

**Conteúdo previsto:**

- Editor visual de fluxos com **React Flow** (nós = etapas/agentes, arestas = transições).
- Condições, ramificações, paralelismo e pontos de aprovação humana.
- Integração com **n8n** para sistemas externos.
- Execução, histórico e diagnóstico de falhas.
- Versionamento de fluxos.

**Estado atual:** tela informativa. Nenhuma integração com React Flow, n8n ou execução.
Previsto para a Fase 4.

---

## 4. Nexus Models

**Responsabilidade:** gerenciar o catálogo de modelos e provedores.

**Conteúdo previsto:**

- Provedores: 9Router (nuvem), Ollama (local), extensível a outros.
- Catálogo de modelos: nome, contexto, custo estimado, capacidades.
- Disponibilidade e latência com verificação real.
- Estratégia de roteamento e fallback.

**Estado atual:** cartões de referência com status **“não configurado”**. Nenhuma verificação
de conexão é executada e nenhuma chave é exposta ao frontend. Os dados exibidos vêm de
`frontend/src/config/providers.ts`, explicitamente marcados como referência.

**Relações futuras:** fornecerá modelos para **Agents** e **Workflows**.

---

## 5. Nexus Projects

**Responsabilidade:** organizar o trabalho.

**Implementado na Fase 2:**

- CRUD completo de projetos: nome, descrição, status (`planning`, `active`, `on_hold`,
  `completed`) e datas automáticas em UTC.
- Listagem com busca textual, filtro por status e estados de carregamento/erro/vazio.
- Detalhes, edição e exclusão com confirmação.
- Unicidade de nome garantida no serviço e no banco.
- Cada operação registra um evento real de atividade.

**Ainda não implementado:** tarefas, prioridades, prazos, kanban, dependências, artefatos e
aprovações. Previsto para fases seguintes.

**Relações futuras:** será a origem das tarefas executadas por **Agents** e **Workflows**.

---

## 6. Nexus Memory

**Responsabilidade:** manter a memória compartilhada do escritório.

**Conteúdo previsto:**

- Memórias de curto prazo (contexto de uma tarefa).
- Memórias de longo prazo (decisões, preferências, fatos do projeto).
- Escopos: por agente, por projeto, global.
- Busca semântica e por palavras-chave.
- Revisão, edição e expurgo pelo usuário (memória é dado sensível).

**Estado atual:** tela informativa, sem persistência. Previsto para a Fase 5.

---

## 7. Settings

**Responsabilidade:** configurações gerais da plataforma.

**Implementado na Fase 2:**

- Leitura real de `GET /api/health`, exibindo versão, fase, ambiente e estado do banco.
- Dependências não configuradas aparecem como **“não configurado”**, nunca como “online”.
- Referência às variáveis de ambiente de `.env.example`, sem valores sensíveis.

**Conteúdo previsto:** aparência, segurança e permissões, provedores e credenciais,
comportamento padrão de agentes, exportação/importação de configuração.

---

## Matriz de dependências

| Módulo | Consome | Fornece | Estado na Fase 2 |
| --- | --- | --- | --- |
| HQ | Projects, Agents (leitura) | — | funcional com dados reais |
| Agents | Models, Memory | configurações persistidas | CRUD funcional |
| Workflows | Agents, Models | automações | informativo |
| Models | provedores externos | modelos disponíveis | informativo |
| Projects | Agents, Workflows | projetos | CRUD funcional |
| Memory | Agents, Workflows | contexto, histórico | informativo |
| Settings | API de saúde | configuração global | leitura de saúde real |

A regra de ouro: **dependências apontam para baixo em abstração**. O HQ conhece os módulos;
os módulos não conhecem o HQ.
