# 06 — Segurança e permissões

> A Fase 3 já tem chamada real a um provedor. O que continua **não** existe é execução de
> ferramentas no sistema, acesso a arquivos, automação externa e um modelo completo de
> permissões por agente — essas peças chegam nas fases seguintes.

## Princípios

1. **Menor privilégio** — cada agente recebe apenas as ferramentas necessárias à tarefa.
2. **Aprovação humana** — efeitos externos exigem confirmação explícita do diretor.
3. **Local por padrão** — nada sai da máquina sem configuração deliberada.
4. **Rastreabilidade** — toda ação relevante gera registro auditável.
5. **Segredos fora do código** — chaves no armazenamento seguro do sistema, nunca versionadas.

## Modelo de permissões (futuro)

Permissões serão declaradas por **agente** e refinadas por **tarefa**:

```jsonc
{
  "agent": "programador",
  "tools": {
    "filesystem.read":  { "scope": "workspace" },
    "filesystem.write": { "scope": "workspace", "requires_approval": true },
    "shell.execute":    { "enabled": false },
    "web.search":       { "enabled": true, "rate_limit": 20 }
  },
  "models": ["local:*", "cloud:economy"],
  "max_tokens_per_task": 120000
}
```

**Decisão:** permissões declarativas em dados (não em código) permitem auditar, versionar e
alterar comportamento sem recompilar. O padrão é **negado** — uma ferramenta ausente da lista
está desabilitada.

## Níveis de autonomia

| Nível | Comportamento | Exemplo |
| --- | --- | --- |
| 0 — Sugerir | apenas propõe; nada executa | rascunho de resposta |
| 1 — Preparar | produz artefato sem aplicar | gerar arquivo em área temporária |
| 2 — Aplicar com aprovação | executa após confirmação | escrever arquivo no projeto |
| 3 — Autônomo supervisionado | executa e reporta; limites rígidos | organizar tarefas internas |

A Fase 3 opera entre os níveis **0 e 1**: o Nexus envia uma entrada a um modelo e apresenta a
resposta, mas não escreve nada no sistema nem provoca efeito externo. Os níveis 2 e 3 exigem
auditoria e orçamento ainda não implementados.

## Aprovações

- Toda ação de nível ≥ 2 cria uma solicitação de aprovação com: agente, ação, alvo, efeito
  esperado e reversibilidade.
- Aprovações são registradas com data/hora e não podem ser apagadas do histórico.
- Ações irreversíveis (excluir, publicar, enviar mensagem) exigem confirmação adicional.

## Segredos e credenciais

| Regra | Implementação |
| --- | --- |
| Não versionar | `.env` no `.gitignore`; apenas `.env.example` público |
| Não logar | a chave nunca entra em log; erros de provedor são sanitizados |
| Não enviar ao browser | a chave fica no backend; o frontend só vê metadados |
| Não ir para o banco | `integration_settings` guarda URL e permissões, nunca a chave |
| Armazenamento seguro | Windows Credential Manager via `keyring` (`WinVaultKeyring`) |
| Alternativa explícita | `NINEROUTER_API_KEY` no ambiente do backend |
| Não commitar por acidente | revisão de segurança antes de cada commit |
| Rotação | manual, pela própria interface (botão "Remover chave") |

**O que a API devolve sobre a credencial:** apenas `key_configured` (booleano), `key_source`
(`credential_manager`, `environment` ou `none`) e `storage_backend`. O valor nunca é lido de
volta, nem parcialmente.

**Endpoint fora do loopback:** por padrão só `127.0.0.1`, `localhost` e `::1` são aceitos.
Endereços remotos exigem `allow_remote = true` explícito, que também é auditado na atividade.

Este repositório foi revisado antes do primeiro commit para garantir que nenhuma credencial
fosse incluída, e a cada fase seguinte.

## Dados e privacidade

- SQLite local, arquivo em `data/` (ignorado pelo Git).
- O 9Router é acessado **somente pelo backend**, por padrão em loopback.
- Os prompts enviados e as respostas recebidas ficam no banco local; a tela mostra o modelo
  solicitado e o resolvido lado a lado para auditoria.
- Erros do 9Router são reduzidos a uma mensagem curta e um código antes de serem persistidos.
- Memória compartilhada é dado sensível (fase futura): o usuário poderá **ver, editar e
  expurgar**.

## Superfície de ataque por fase

| Fase | Superfície | Controle |
| --- | --- | --- |
| 1 (concluída) | arquivos locais, dependências npm/pip | revisão de dependências, `.gitignore` |
| 2 (concluída) | API local e banco SQLite | bind em `127.0.0.1`, CORS restrito, validação de entrada, erros sanitizados |
| 3 (concluída) | chamadas a provedores | chave no Credential Manager, loopback por padrão, timeouts, erros sanitizados, sem chave no frontend |
| 4 | execução de ferramentas | permissões declarativas, sandbox, aprovação |
| 5 | integrações externas (n8n) | tokens com escopo mínimo, webhooks autenticados |

## Checklist antes de cada commit

- [ ] `git status` mostra apenas arquivos pretendidos.
- [ ] Nenhum `.env`, banco, log ou dependência instalada está staged.
- [ ] Nenhuma chave, token ou senha no diff (`git diff --staged`).
- [ ] Build e verificação de tipos passam.
- [ ] Novas dependências justificadas.

## O que ainda não existe

- Sistema de permissões em execução.
- Sandbox de execução.
- Aprovação humana antes de cada tarefa.
- Auditoria completa por ferramenta.
- Gestão de sessões/usuários (o projeto é pessoal e local).

Esses itens entram junto com a capacidade de executar ferramentas — nunca depois dela.
