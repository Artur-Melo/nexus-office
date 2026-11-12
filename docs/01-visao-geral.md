# 01 — Visão geral do Nexus Office

## O que é

O **Nexus Office** é uma plataforma pessoal para **gerenciar e orquestrar agentes de IA** como
se fossem funcionários de um escritório digital. Cada agente tem uma função, um conjunto de
ferramentas e um escopo de atuação. O usuário é o **diretor**: define prioridades, aprova
trabalhos e acompanha os resultados.

A analogia do escritório é o guia de produto:

| Escritório real | Nexus Office |
| --- | --- |
| Diretor | Você (usuário) |
| Funcionários especializados | Agentes de IA (programador, pesquisador, analista...) |
| Procedimentos internos | Workflows e regras de delegação |
| Memória da empresa | Memória compartilhada entre agentes |
| Fornecedores externos | Provedores de modelos (9Router, Ollama) |
| Estação de trabalho | Interface web local |

## Por que existe

Ferramentas de IA atuais são, em geral, conversas isoladas. O Nexus Office propõe algo
diferente: um ambiente único em que vários agentes **colaboram**, **dividem tarefas** e
**compartilham contexto**, sob controle explícito do usuário.

Os objetivos práticos são:

1. **Reduzir custo** — usar modelos locais para tarefas simples e modelos na nuvem apenas
   quando a qualidade exigir.
2. **Reduzir dependência de cotas** — distribuir o trabalho entre provedores e modelos.
3. **Manter o controle** — nenhuma execução acontece sem aprovação e rastreabilidade.
4. **Evoluir gradualmente** — arquitetura modular, com cada módulo entregue e validado isoladamente.

## Princípios de projeto

- **Fundação antes de funcionalidade.** Estrutura clara e documentada vem antes de recursos.
- **Nada fingido.** O que ainda não existe aparece como *planejado*, não como *funcionando*.
- **Local por padrão.** Tudo roda na máquina do usuário; nada é enviado a terceiros sem
  configuração explícita.
- **Módulos independentes.** Cada área (HQ, Agents, Workflows, Models, Projects, Memory,
  Settings) tem fronteiras claras e se comunica por contratos definidos.
- **Simplicidade extensível.** Poucas dependências, código legível, pontos de extensão óbvios.

## O que já existe (Fases 1, 2 e 3)

- Estrutura de repositório para frontend, backend, documentação e scripts.
- Documentação de arquitetura, módulos, comunicação, modelos, segurança, API e roadmap.
- Interface navegável do **Nexus HQ**, com identidade visual consolidada.
- Banco **SQLite local** com migrações versionadas e criação automática no startup.
- **CRUD real de projetos** e **cadastro real de agentes** (como configurações persistidas).
- **Nexus HQ lendo dados reais**: contadores, execuções e atividade recente vêm do banco.
- Cliente HTTP centralizado no frontend, com tipagem, estados de carregamento, erro e vazio.
- **Integração real com o 9Router**: conexão verificada, credencial no Windows Credential
  Manager e catálogo com os 424 modelos do serviço.
- **Execução real de tarefas** pelo 9Router, com modelo solicitado, modelo resolvido, uso de
  tokens, latência e histórico persistido.
- Testes automatizados de backend e frontend, build de produção e validação E2E.
- Repositório Git versionado.

## O que ainda não existe

- Agentes autônomos, orquestração entre agentes ou execução real de comandos.
- Integração com Ollama, IA local, n8n ou LangGraph.
- Roteamento automático entre modelos — o fallback continua sendo do 9Router.
- Memória compartilhada funcional.
- Aprovação humana antes de cada execução.
- Sistema de permissões completo.
- Tarefas, prazos, quadro kanban e orçamento por projeto.

> A interface não exibe mais atividades fictícias. Quando não há registros, o HQ mostra
> estados vazios; a atividade recente lista apenas operações realmente executadas no banco.
> A conexão com o 9Router é verificada de verdade: quando a verificação falha, o painel
> mostra "não verificado" em vez de afirmar que está online.

## Público

O projeto é pessoal, mas a documentação foi escrita para ser compreensível por quem está
aprendendo desenvolvimento de software e participa das decisões. Sempre que possível, os
documentos explicam **o conceito**, **a decisão** e **o motivo**.
