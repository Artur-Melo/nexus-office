# 03 — Módulos e responsabilidades

O Nexus Office é dividido em sete módulos. Cada um tem **uma responsabilidade principal**,
um conjunto de telas e um contrato claro com os demais. Essa separação evita que o projeto se
transforme em um monólito difícil de evoluir.

> **Estado atual:** Fase 3 concluída. **Nexus HQ**, **Nexus Models**, **Nexus Agents**,
> **Nexus Executions**, **Nexus Projects** e **Settings** operam com dados reais da API local.
> **Nexus Workflows** e **Nexus Memory** continuam como telas informativas, reservadas para as
> próximas fases.

---

## 1. Nexus HQ

**Responsabilidade:** ser o painel de controle do diretor.

**Implementado na Fase 3:**

- Total de agentes, agentes ativos, total de projetos e projetos em andamento — todos lidos do
  banco via `GET /api/hq/summary`.
- Contadores de **execuções**: total, bem-sucedidas, com falha e em timeout.
- Lista dos projetos com status `active`, consultada em `GET /api/projects?status=active`.
- Lista das **últimas execuções** com agente, status e modelo resolvido.
- **Estado real do 9Router**, consultado em paralelo e tolerante a falha: quando a verificação
  falha, o painel diz "não verificado" em vez de inventar um estado.
- Atividade recente real (`activity_events`), gerada por criação, edição e exclusão de
  projetos e agentes, e por execuções concluídas, falhadas ou interrompidas.
- Estados vazios elaborados quando não há projetos, execuções ou atividade.

**O que não faz:** não cadastra agentes, não edita projetos, não executa tarefas. É
**somente leitura** — agrega e apresenta. As ações acontecem nos módulos específicos.

**Importante:** nenhuma atividade é inventada. Se o banco está vazio, o painel mostra zero e
explica o próximo passo.

---

## 2. Nexus Agents

**Responsabilidade:** gerenciar o quadro de agentes de IA.

**Implementado na Fase 3:**

- CRUD completo como **configuração persistida**: nome, função/especialidade, descrição,
  modelo preferencial e status (`active`, `paused`, `configuring`).
- Listagem com busca textual e filtro por status.
- Detalhes em modal, edição e exclusão com confirmação.
- **Modelo preferencial escolhido no catálogo real** do 9Router, com opção vazia e opção extra
  para um valor que não está mais no catálogo — a edição nunca perde um dado válido.
- Unicidade de nome garantida no serviço e no banco.
- Cada operação registra um evento real de atividade.

**O que não faz:** o agente não é executado aqui. O **Nexus Executions** usa o modelo
preferencial do agente como padrão, mas a execução em si acontece no módulo próprio.

**Relações futuras:** consumirá modelos do **Nexus Models** (já implementado), participa de
fluxos do **Nexus Workflows** e será decomposto em etapas pelo orquestrador.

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

**Responsabilidade:** gerenciar a conexão com o 9Router e o catálogo de modelos.

**Implementado na Fase 3:**

- **Conexão real** com o 9Router: base URL, permissão de acesso remoto e credencial.
- Chave gravada no **Windows Credential Manager** (ou lida de `NINEROUTER_API_KEY`); a tela
  nunca a exibe, nem depois de salva.
- **Teste de conexão** com a configuração já salva, informando latência e total de modelos.
- **Catálogo real** lido de `GET /v1/models`, com cache local de 5 minutos e atualização
  manual.
- Busca por modelo ou provedor, filtro por provedor e destaque para o **Arsenal**, que é
  identificado como *combo*.
- Quando o 9Router falha mas existe cache, a tela avisa que o catálogo é antigo em vez de
  fingir que está atualizado.

**Fora de escopo:** Ollama, IA local, custo estimado e estratégia de fallback — o fallback
continua sendo do 9Router, e o Nexus não o reimplementa.

**Relações futuras:** fornecerá modelos para **Agents**, **Executions** e **Workflows**.

---

## 5. Nexus Executions

**Responsabilidade:** executar tarefas de verdade e registrar o resultado.

**Implementado na Fase 3:**

- Formulário com agente, projeto opcional, modelo e tarefa.
- **Execução síncrona**: o botão fica bloqueado enquanto o 9Router responde, e a duplicação
  de envio é impedida.
- Modelo opcional: em branco, usa o preferencial do agente.
- Resultado com a resposta real, **modelo solicitado** e **modelo resolvido** lado a lado,
  uso de tokens e latência.
- Erros do 9Router apresentados com mensagem sanitizada e código de erro.
- **Histórico persistido**, com detalhe em modal e recarga após cada execução.

**Fora de escopo:** streaming, retry, fila, aprovação humana e conversa com memória.

**Relações futuras:** consumirá o catálogo do **Nexus Models** e a identidade do **Nexus
Agents**, e será a base sobre a qual o **Nexus Workflows** orquestra etapas.

---

## 6. Nexus Projects

**Responsabilidade:** organizar o trabalho.

**Implementado na Fase 3 (herdado da Fase 2):**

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

## 7. Nexus Memory

**Responsabilidade:** manter a memória compartilhada do escritório.

**Conteúdo previsto:**

- Memórias de curto prazo (contexto de uma tarefa).
- Memórias de longo prazo (decisões, preferências, fatos do projeto).
- Escopos: por agente, por projeto, global.
- Busca semântica e por palavras-chave.
- Revisão, edição e expurgo pelo usuário (memória é dado sensível).

**Estado atual:** tela informativa, sem persistência. Previsto para a Fase 5.

---

## 8. Settings

**Responsabilidade:** configurações gerais da plataforma.

**Implementado na Fase 3:**

- Leitura real de `GET /api/health`, exibindo versão, fase, ambiente e estado do banco.
- Estado das dependências honesto: `configured` para os provedores significa "há credencial",
  não "o serviço respondeu".
- Referência às variáveis de ambiente de `.env.example`, sem valores sensíveis.

**Conteúdo previsto:** aparência, segurança e permissões, provedores e credenciais,
comportamento padrão de agentes, exportação/importação de configuração.

---

## Matriz de dependências

| Módulo | Consome | Fornece | Estado na Fase 3 |
| --- | --- | --- | --- |
| HQ | Projects, Agents, Executions, Models (leitura) | — | funcional com dados reais |
| Agents | Models (catálogo) | configurações persistidas | CRUD funcional |
| Executions | Agents, Models, 9Router | execuções e histórico | funcional com chamadas reais |
| Workflows | Agents, Models | automações | informativo |
| Models | 9Router | modelos disponíveis | funcional com catálogo real |
| Projects | Agents, Workflows | projetos | CRUD funcional |
| Memory | Agents, Workflows | contexto, histórico | informativo |
| Settings | API de saúde | configuração global | leitura de saúde real |

A regra de ouro: **dependências apontam para baixo em abstração**. O HQ conhece os módulos;
os módulos não conhecem o HQ.
