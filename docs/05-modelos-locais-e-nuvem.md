# 05 — Estratégia de modelos locais e na nuvem

> **Estado da Fase 3:** a integração com o **9Router** é real e funciona. O catálogo vem de
> `GET /v1/models`, a execução chama `POST /v1/chat/completions` e o resultado é persistido
> no banco local. **Ollama e IA local não fazem parte desta fase**, e o **fallback entre
> modelos continua sendo responsabilidade exclusiva do 9Router** — o Nexus apenas registra o
> modelo que o 9Router devolveu.

## Objetivo

Combinar modelos **locais** (Ollama) e **na nuvem** (9Router) para equilibrar **custo**,
**qualidade**, **privacidade** e **disponibilidade**. Na Fase 3, apenas o caminho do 9Router
está implementado.

## Papéis de cada provedor

### Ollama — modelos locais (fora da Fase 3)

| Aspecto | Detalhe |
| --- | --- |
| Endpoint | `http://127.0.0.1:11434` |
| Custo marginal | zero (usa hardware próprio) |
| Privacidade | total — dados não saem da máquina |
| Pontos fortes | tarefas repetitivas, classificação, resumo, rascunhos, código simples |
| Limitações | qualidade menor, depende de RAM/GPU, velocidade variável |

**Uso previsto (fase futura):** primeira tentativa para tarefas de baixa complexidade;
processamento de dados sensíveis que não devem sair da máquina.

### 9Router — modelos na nuvem (integrado na Fase 3)

| Aspecto | Detalhe |
| --- | --- |
| Endpoint | `http://127.0.0.1:20128/v1` (gateway local do provedor) |
| Custo marginal | por token |
| Privacidade | dados enviados ao provedor |
| Pontos fortes | raciocínio complexo, código avançado, textos longos, combos configuráveis |
| Limitações | custo e cotas; requer chave configurada |

**Uso na Fase 3:** é a única fonte de modelos. O Nexus lê o catálogo, envia o modelo pedido e
guarda o modelo resolvido.

> **Atenção:** o modelo nativo do OpenCode não é o mesmo modelo disponibilizado pelo 9Router.
> São cadastros e configurações independentes. O Nexus Office fala com o 9Router pelo endpoint
> local acima, com credencial própria, e **não altera** a instalação, a configuração global,
> as credenciais nem os combos do 9Router.

## O combo Arsenal

No catálogo real, `arsenal` aparece com `owned_by: "combo"`. Isso significa que o id enviado
não é um modelo concreto: o 9Router decide qual modelo atende à requisição.

Por isso o Nexus guarda **dois campos separados** em cada execução:

| Campo | Significado |
| --- | --- |
| `model_requested` | o id que o Nexus enviou (`arsenal`) |
| `model_resolved` | o id concreto que o 9Router devolveu (ex.: `minimax-m3.1-flash-free`) |

Essa separação é o registro auditável de que o roteamento aconteceu no 9Router, e não no
Nexus.

## Política de roteamento (planejada)

O **roteamento e o fallback pertencem ao 9Router**. O Nexus envia o modelo pedido e registra
o modelo que veio de volta — nunca escolhe um substituto por conta própria. A política abaixo
descreve o que o Nexus poderia *pedir* ao 9Router em fases futuras, e não uma lógica de
fallback implementada aqui:

1. **Restrição de política** — a tarefa contém dados marcados como locais? → pedir um modelo local.
2. **Capacidade** — a tarefa exige contexto maior que o suportado pelo modelo local? → nuvem.
3. **Complexidade** — tarefa classificada como simples → local; complexa → nuvem.
4. **Orçamento** — sem saldo/cota restante → pedir um modelo mais econômico.
5. **Indisponibilidade** — o 9Router aplica o próprio fallback e devolve o modelo resolvido.

Cada agente tem uma **preferência** (modelo principal), definida no Nexus Models e usada como
padrão na execução.

### Perfis sugeridos (exemplos, para fases futuras)

> Alternativas abaixo são **combos do 9Router**: o Nexus pede um id e o 9Router decide o
> modelo concreto que atende. O Nexus não implementa a troca.

| Perfil | Combo principal | Combo alternativo | Motivo |
| --- | --- | --- | --- |
| Rápido / barato | local pequeno | local médio | volume alto, baixa complexidade |
| Equilibrado | local médio | nuvem econômica | custo controlado com qualidade |
| Precisão | nuvem avançada | local médio | decisões críticas e código complexo |
| Privado | local médio | — | proibido sair da máquina |

## Como a integração foi feita

O 9Router expõe uma API compatível com o formato OpenAI. O backend conversa com ele por um
único cliente, `app/services/ninerouter.py`:

```python
class NineRouterClient:
    def list_models(self) -> list[dict]: ...
    def chat_completion(self, model: str, prompt: str) -> ChatCompletion: ...
```

**Por que não uma interface `ModelProvider` genérica:** a Fase 3 tem **um** provedor. Criar a
abstração agora seria especularidade. Quando o Ollama entrar, a abstração passa a ter dois
implementadores reais — e aí vale a pena.

**O que o cliente garante:**

- Bearer com a chave do armazenamento seguro.
- Timeout configurável (até 120 s por padrão).
- Erros normalizados: `ninerouter_timeout`, `ninerouter_unavailable`,
  `ninerouter_auth_failed`, `ninerouter_rejected`, `ninerouter_invalid_response`.
- URL e chave resolvidas **a cada requisição**, para que salvar a configuração valha na
  chamada seguinte, sem reiniciar a API.

## Credenciais

- A chave fica **somente no backend**, no Windows Credential Manager (`keyring`).
- Alternativa explícita: `NINEROUTER_API_KEY` no ambiente do backend, útil quando o
  Credential Manager não está disponível.
- O frontend recebe apenas metadados: se a chave existe, de onde veio, e o resultado da
  verificação de conexão.
- Nenhuma chave é exibida em tela, log, resposta da API ou arquivo versionado.
- A chave pode ser removida pela própria interface.

## Medição de custo

Cada execução registra: modelo solicitado, modelo resolvido, tokens de entrada/saída, latência,
tarefa e resultado. O painel HQ mostra contadores de sucesso, falha e timeout.

O **custo em dinheiro** ainda não é calculado: o 9Router não expõe preço por modelo na API
usada nesta fase. Preferimos mostrar "—" a inventar uma tabela de preços desatualizada.

## O que não foi feito

- Roteamento automático entre modelos — continua no 9Router.
- Integração com Ollama ou qualquer IA local.
- Download automático de modelos.
- Envio de dados para a nuvem sem configuração explícita.
- Uso de credenciais do OpenCode como atalho (a chave do Nexus é a própria).
- Streaming, retry, fila e aprovação humana.

## Critérios para considerar a integração concluída

1. ✅ Listar modelos do 9Router via API — `GET /v1/models`, 424 modelos no catálogo real.
2. ✅ Executar uma completion real — validado com `arsenal`.
3. ✅ Reportar saúde e latência de forma honesta, inclusive "indisponível".
4. ✅ Registrar tokens e latência por chamada.
5. ✅ Falhar de forma segura quando a credencial está ausente.
6. ⏳ Integração com Ollama — fase futura.
7. ⏳ Custo estimado por chamada — depende de dados de preço do 9Router.
