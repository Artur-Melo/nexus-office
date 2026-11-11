# 03 — Módulos e responsabilidades

O Nexus Office é dividido em sete módulos. Cada um tem **uma responsabilidade principal**,
um conjunto de telas e um contrato claro com os demais. Essa separação evita que o projeto se
transforme em um monólito difícil de evoluir.

> Os módulos abaixo estão **planejados**. Na Fase 1 existem apenas o painel do Nexus HQ e
> telas iniciais (estados vazios) dos demais.

---

## 1. Nexus HQ

**Responsabilidade:** ser o painel de controle do diretor.

**Conteúdo previsto:**

- Visão geral das atividades do escritório.
- Tarefas em andamento e sua situação.
- Indicadores gerais (agentes, tarefas, workflows, consumo).
- Atividade recente dos agentes.
- Estado dos provedores de IA.
- Acesso rápido aos demais módulos.

**O que não faz:** não cadastra agentes, não edita workflows, não executa tarefas. É
**somente leitura** — agrega e apresenta.

**Estado na Fase 1:** protótipo visual completo com dados de demonstração sinalizados.

---

## 2. Nexus Agents

**Responsabilidade:** gerenciar o quadro de agentes de IA.

**Conteúdo previsto:**

- Cadastro de agentes: nome, função, descrição, ícone.
- Configuração: modelo preferido, provedor, temperatura, limite de tokens.
- Ferramentas permitidas (arquivos, web, código, planilhas).
- Escopo e nível de autonomia.
- Acompanhamento: tarefas atribuídas, histórico, desempenho.
- Ativar/desativar agentes.

**Relações:** consome modelos do **Nexus Models**, executa tarefas do **Nexus Projects**,
participa de fluxos do **Nexus Workflows** e lê/escreve no **Nexus Memory**.

**Estado na Fase 1:** estado vazio com descrição do cadastro futuro.

---

## 3. Nexus Workflows

**Responsabilidade:** construir e operar automações visuais.

**Conteúdo previsto:**

- Editor visual de fluxos com **React Flow** (nós = etapas/agentes, arestas = transições).
- Condições, ramificações, paralelismo e pontos de aprovação humana.
- Integração com **n8n** para sistemas externos.
- Execução, histórico e diagnóstico de falhas.
- Versionamento de fluxos.

**Relações:** orquestra **Agents**, usa **Models**, persiste resultados em **Projects** e
**Memory**.

**Estado na Fase 1:** tela inicial explicando o editor; **nenhuma** integração com React Flow
ou n8n.

---

## 4. Nexus Models

**Responsabilidade:** gerenciar o catálogo de modelos e provedores.

**Conteúdo previsto:**

- Provedores: 9Router (nuvem), Ollama (local), extensível a outros.
- Catálogo de modelos: nome, contexto, custo estimado, capacidades.
- Disponibilidade e latência (verificação real, quando implementado).
- Preferências por função de agente.
- Estratégia de roteamento e fallback.

**Relações:** fornece modelos para **Agents** e **Workflows**; nunca expõe chaves ao frontend.

**Estado na Fase 1:** cartões de provedores com status **“não configurado”** e campos
planejados. Nenhuma verificação de conexão é executada.

---

## 5. Nexus Projects

**Responsabilidade:** organizar o trabalho.

**Conteúdo previsto:**

- Projetos com nome, descrição, objetivo e prazo.
- Tarefas com prioridade, responsável (agente), status e dependências.
- Visões em lista e em quadro (kanban).
- Histórico de execução e artefatos gerados.
- Aprovações do diretor.

**Relações:** origem das tarefas executadas por **Agents** e **Workflows**; resultados
registrados em **Memory**.

**Estado na Fase 1:** estado vazio com prévia da estrutura de tarefas.

---

## 6. Nexus Memory

**Responsabilidade:** manter a memória compartilhada do escritório.

**Conteúdo previsto:**

- Memórias de curto prazo (contexto de uma tarefa).
- Memórias de longo prazo (decisões, preferências, fatos do projeto).
- Escopos: por agente, por projeto, global.
- Busca semântica e por palavras-chave.
- Revisão, edição e expurgo pelo usuário (memória é dado sensível).

**Relações:** alimentada por **Agents** e **Workflows**; consultada antes de novas tarefas.

**Estado na Fase 1:** estado vazio com explicação dos tipos de memória.

---

## 7. Settings

**Responsabilidade:** configurações gerais da plataforma.

**Conteúdo previsto:**

- Aparência (tema, densidade, idioma).
- Segurança e permissões (aprovações, limites, auditoria).
- Provedores e credenciais (referências, nunca valores expostos).
- Comportamento padrão de agentes.
- Exportação/importação de configuração.

**Relações:** transversal a todos os módulos.

**Estado na Fase 1:** tela informativa somente leitura, apontando as variáveis de ambiente
previstas em `.env.example`.

---

## Matriz de dependências

| Módulo | Consome | Fornece |
| --- | --- | --- |
| HQ | todos (leitura) | — |
| Agents | Models, Memory | tarefas, resultados |
| Workflows | Agents, Models | automações |
| Models | provedores externos | modelos disponíveis |
| Projects | Agents, Workflows | tarefas, projetos |
| Memory | Agents, Workflows | contexto, histórico |
| Settings | — | configuração global |

A regra de ouro: **dependências apontam para baixo em abstração**. O HQ conhece os módulos;
os módulos não conhecem o HQ.
