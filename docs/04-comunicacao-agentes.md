# 04 — Estratégia futura de comunicação entre agentes

> Este documento descreve a **estratégia planejada** para as próximas fases. A Fase 3
> entrega a execução real de **uma tarefa por vez** (ver `docs/03-modulos.md`), mas a
> comunicação entre agentes ainda não existe: não há envelope de mensagem, não há
> orquestrador e não há delegação. O que está descrito abaixo é o alvo das fases
> seguintes.

## O problema

Vários agentes trabalhando juntos geram três riscos:

1. **Explosão de contexto** — cada agente recebe tudo de todos, multiplicando tokens e custo.
2. **Loops infinitos** — agentes conversam entre si sem chegar a um resultado.
3. **Perda de controle** — ações acontecem sem o diretor saber ou aprovar.

A estratégia abaixo existe para conter esses riscos.

## Modelo de coordenação: supervisor + especialistas

Em vez de agentes conversando livremente (mesh), adotaremos uma **hierarquia explícita**:

```
                 ┌──────────────┐
                 │   Diretor    │  (usuário)
                 └──────┬───────┘
                        │ aprova / prioriza
                 ┌──────▼───────┐
                 │  Supervisor  │  (agente coordenador)
                 └──┬───┬───┬───┘
        delega      │   │   │
        ┌───────────┘   │   └───────────┐
        ▼               ▼               ▼
 ┌────────────┐  ┌────────────┐  ┌────────────┐
 │ Programador│  │ Pesquisador│  │  Analista  │
 └────────────┘  └────────────┘  └────────────┘
        │               │               │
        └───────────────┴───────────────┘
                        ▼
              ┌──────────────────┐
              │ Memória / Estado │
              └──────────────────┘
```

**Por quê:** a hierarquia reduz o número de trocas, deixa claro quem decide e facilita
auditoria. O supervisor é o único que fala com o diretor.

## Contrato de mensagens

Toda comunicação entre agentes usa um envelope padronizado. Isso permite registrar, validar e
reproduzir interações.

```jsonc
{
  "id": "msg_01H...",              // identificador único
  "task_id": "task_01H...",        // tarefa de origem
  "from": "supervisor",            // remetente
  "to": "programador",             // destinatário
  "type": "delegation",            // delegation | result | question | error
  "intent": "Implementar validação de formulário",
  "payload": { },                  // conteúdo específico do tipo
  "context_refs": ["mem_01H..."],  // referências, não cópias de contexto
  "created_at": "2026-01-01T12:00:00Z",
  "requires_approval": false
}
```

**Decisões e motivos:**

- **`context_refs` em vez de contexto embutido:** evita duplicar texto entre mensagens e
  reduz tokens. O agente resolve referências ao processar.
- **`type` fechado:** poucos tipos significam validação simples e interface previsível.
- **`task_id` sempre presente:** qualquer mensagem pode ser rastreada até o trabalho original.
- **`requires_approval`:** o ponto de controle que impede efeitos externos sem consentimento.

## Estado compartilhado

O estado do fluxo é um objeto único e versionado, gerenciado pelo orquestrador (LangGraph):

```python
class OfficeState(TypedDict):
    task_id: str
    brief: str                 # pedido original
    plan: list[str]            # decomposição do supervisor
    artifacts: dict[str, str]  # resultados por agente
    open_questions: list[str]
    approvals: list[str]       # aprovações registradas
    budget: Budget             # tokens, custo, tempo
```

Agentes **leem** o estado e **devolvem atualizações parciais**. Nenhum agente escreve
diretamente no estado de outro. O orquestrador aplica as mudanças, o que mantém consistência.

## Ciclo de uma tarefa

1. **Intake** — o diretor cria a tarefa; o supervisor recebe apenas o briefing.
2. **Plano** — supervisor decompõe em etapas e define responsáveis.
3. **Delegação** — cada especialista recebe sua parte + referências de contexto.
4. **Execução** — especialista trabalha com ferramentas permitidas; sem efeitos externos.
5. **Consolidação** — supervisor reúne resultados e detecta conflitos/lacunas.
6. **Aprovação** — diretor revisa; pode aprovar, editar ou rejeitar.
7. **Publicação** — só após aprovação o resultado é aplicado (arquivo, mensagem, automação).
8. **Memória** — decisões e fatos relevantes são gravados com escopo definido.

## Guarda-corpos

| Risco | Mitigação |
| --- | --- |
| Custo descontrolado | orçamento por tarefa (tokens, tempo, chamadas) com parada automática |
| Loop entre agentes | limite de rodadas e detecção de repetição de intenção |
| Contexto excessivo | referências + resumo progressivo; janela por agente |
| Ação indevida | permissões por ferramenta e aprovação humana para efeitos externos |
| Alucinação em resultado | verificação por agente revisor e citação de fontes |
| Vazamento de dados | execução local por padrão; envio à nuvem exige configuração explícita |

## Formato de resultado

Todo agente devolve o mesmo formato, o que simplifica a interface:

```jsonc
{
  "status": "done",             // done | needs_input | failed
  "summary": "Resumo em 1–3 frases",
  "details": "Conteúdo produzido",
  "artifacts": [{ "name": "arquivo", "kind": "text" }],
  "confidence": 0.82,
  "open_questions": [],
  "suggested_next": []
}
```

## O que será validado nas próximas fases

- Envelope de mensagem e validação de esquema.
- Grafo mínimo supervisor → um especialista → consolidação.
- Registro de execução (log auditável, sem conteúdo sensível).
- Orçamento por tarefa com parada automática.

A base já existe na Fase 3: a tabela `executions` é o registro auditável de cada
tarefa, com modelo pedido, modelo resolvido, tokens, latência e erro sanitizado.
Falta transformar esse registro isolado em um grafo de execuções encadeadas.

Somente depois disso os agentes ganham ferramentas reais.
