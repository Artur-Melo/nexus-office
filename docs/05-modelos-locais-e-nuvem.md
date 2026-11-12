# 05 — Estratégia de modelos locais e na nuvem

> Documento de **planejamento**. Nenhuma integração está ativa na Fase 2: o campo
> “modelo preferencial” dos agentes é apenas uma referência textual e nenhuma chamada é feita
> ao 9Router ou ao Ollama. O catálogo funcional de modelos está previsto para a Fase 3.

## Objetivo

Combinar modelos **locais** (Ollama) e **na nuvem** (9Router) para equilibrar **custo**,
**qualidade**, **privacidade** e **disponibilidade**.

## Papéis de cada provedor

### Ollama — modelos locais

| Aspecto | Detalhe |
| --- | --- |
| Endpoint | `http://127.0.0.1:11434` |
| Custo marginal | zero (usa hardware próprio) |
| Privacidade | total — dados não saem da máquina |
| Pontos fortes | tarefas repetitivas, classificação, resumo, rascunhos, código simples |
| Limitações | qualidade menor, depende de RAM/GPU, velocidade variável |

**Uso previsto:** primeira tentativa para tarefas de baixa complexidade; processamento de dados
sensíveis que não devem sair da máquina.

### 9Router — modelos na nuvem

| Aspecto | Detalhe |
| --- | --- |
| Endpoint | `http://127.0.0.1:20128/v1` (gateway local do provedor) |
| Custo marginal | por token |
| Privacidade | dados enviados ao provedor |
| Pontos fortes | raciocínio complexo, código avançado, textos longos |
| Limitações | custo e cotas; requer chave configurada |

**Uso previsto:** tarefas que exigem qualidade superior, revisão crítica e situações em que o
modelo local falhou ou foi insuficiente.

> **Atenção:** o modelo nativo do OpenCode não é o mesmo modelo disponibilizado pelo 9Router.
> São cadastros e configurações independentes. O Nexus Office fala com o 9Router pelo endpoint
> local acima, com credencial própria, e **não altera** a configuração global do OpenCode.

## Política de roteamento (planejada)

A escolha do modelo será **explícita e auditável**, não mágica. Ordem de decisão:

1. **Restrição de política** — a tarefa contém dados marcados como locais? → Ollama apenas.
2. **Capacidade** — a tarefa exige contexto maior que o suportado pelo modelo local? → nuvem.
3. **Complexidade** — tarefa classificada como simples → local; complexa → nuvem.
4. **Orçamento** — sem saldo/cota restante → tentar local; se insuficiente, avisar o diretor.
5. **Fallback** — provedor indisponível → próximo candidato da lista, registrando o motivo.

Cada agente terá uma **preferência** (modelo principal + fallback), definida no Nexus Models.

### Perfis sugeridos (exemplos)

| Perfil | Modelo principal | Fallback | Motivo |
| --- | --- | --- | --- |
| Rápido / barato | local pequeno | local médio | volume alto, baixa complexidade |
| Equilibrado | local médio | nuvem econômica | custo controlado com qualidade |
| Precisão | nuvem avançada | local médio | decisões críticas e código complexo |
| Privado | local médio | — | proibido sair da máquina |

## Como a integração será feita

Ambos os provedores expõem APIs compatíveis com o formato OpenAI. Isso permite uma **interface
única** no backend:

```python
class ModelProvider(Protocol):
    def list_models(self) -> list[ModelInfo]: ...
    def complete(self, request: CompletionRequest) -> CompletionResult: ...
    def health(self) -> ProviderHealth: ...
```

Implementações: `NineRouterProvider` e `OllamaProvider`. O restante do sistema depende apenas
da interface, então adicionar um novo provedor não altera agentes nem workflows.

**Por quê essa abstração:** evita espalhar `if provider == ...` pelo código e permite testar
com um provedor falso (fake), sem custo e sem rede.

## Credenciais

- Chaves ficam **somente no backend**, em `.env` (ignorado pelo Git).
- O frontend recebe apenas metadados (nome do provedor, modelos disponíveis, status).
- Nenhuma chave é exibida em tela, log ou mensagem de erro.
- Rotação de chave é manual, documentada em Settings.

## Medição de custo

Cada chamada registra: provedor, modelo, tokens de entrada/saída, latência, tarefa e resultado.
O HQ poderá exibir custo estimado e economia obtida ao preferir modelos locais.

Sem essa medição, “reduzir custos” seria uma afirmação sem evidência.

## O que não será feito

- Roteamento automático **nesta fase**.
- Download automático de modelos.
- Envio de dados para a nuvem sem configuração explícita.
- Uso de credenciais do OpenCode como atalho.

## Critérios para considerar a integração concluída (fase futura)

1. Listar modelos de cada provedor via API.
2. Executar uma completion simples em cada um.
3. Reportar saúde e latência de forma honesta (inclusive “indisponível”).
4. Registrar tokens e custo por chamada.
5. Falhar de forma segura quando a credencial estiver ausente.
