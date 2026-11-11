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

## O que já existe (Fase 1)

- Estrutura de repositório para frontend, backend, documentação e scripts.
- Documentação de arquitetura, módulos, comunicação, modelos, segurança e roadmap.
- Protótipo visual navegável do **Nexus HQ** com estados iniciais dos demais módulos.
- Esqueleto de API Python com endpoint de saúde.
- Repositório Git inicializado e versionado.

## O que ainda não existe

- Agentes autônomos ou execução real de comandos.
- Conexão funcional com 9Router, Ollama, n8n ou LangGraph.
- Roteamento automático entre modelos.
- Memória compartilhada funcional.
- Sistema de permissões completo.
- Banco de dados em uso (SQLite está previsto, não implementado).

> A interface apresenta números e atividades **de demonstração**, sinalizados na tela.
> Eles servem para validar hierarquia visual e layout, não para representar dados reais.

## Público

O projeto é pessoal, mas a documentação foi escrita para ser compreensível por quem está
aprendendo desenvolvimento de software e participa das decisões. Sempre que possível, os
documentos explicam **o conceito**, **a decisão** e **o motivo**.
