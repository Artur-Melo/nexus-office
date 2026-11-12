# 06 — Segurança e permissões

> Estratégia planejada para as próximas fases. Na Fase 2 já existe API local e banco SQLite,
> mas não há execução de agentes, chamadas a provedores, ferramentas ou efeitos externos.

## Princípios

1. **Menor privilégio** — cada agente recebe apenas as ferramentas necessárias à tarefa.
2. **Aprovação humana** — efeitos externos exigem confirmação explícita do diretor.
3. **Local por padrão** — nada sai da máquina sem configuração deliberada.
4. **Rastreabilidade** — toda ação relevante gera registro auditável.
5. **Segredos fora do código** — chaves apenas em `.env`, nunca versionadas.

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

A Fase 2 opera no **nível 0**: cadastra configurações, mas não executa nada. Níveis 2 e 3
exigem auditoria e orçamento implementados.

## Aprovações

- Toda ação de nível ≥ 2 cria uma solicitação de aprovação com: agente, ação, alvo, efeito
  esperado e reversibilidade.
- Aprovações são registradas com data/hora e não podem ser apagadas do histórico.
- Ações irreversíveis (excluir, publicar, enviar mensagem) exigem confirmação adicional.

## Segredos e credenciais

| Regra | Implementação |
| --- | --- |
| Não versionar | `.env` no `.gitignore`; apenas `.env.example` público |
| Não logar | logger com filtro de chaves; erros de provedor sanitizados |
| Não enviar ao browser | chaves ficam no backend; frontend só vê metadados |
| Não commitar por acidente | revisão de segurança antes de cada commit |
| Rotação | procedimento manual documentado |

Este repositório foi revisado antes do primeiro commit para garantir que nenhuma credencial
fosse incluída.

## Dados e privacidade

- SQLite local, arquivo em `data/` (ignorado pelo Git).
- Memória compartilhada é dado sensível: o usuário pode **ver, editar e expurgar**.
- Dados marcados como locais nunca são enviados a provedores na nuvem.
- Logs de execução guardam metadados; conteúdo sensível é redigido.

## Superfície de ataque por fase

| Fase | Superfície | Controle |
| --- | --- | --- |
| 1 (concluída) | arquivos locais, dependências npm/pip | revisão de dependências, `.gitignore` |
| 2 (atual) | API local e banco SQLite | bind em `127.0.0.1`, CORS restrito, validação de entrada, erros sanitizados |
| 3 | chamadas a provedores | chaves em `.env`, timeouts, tratamento de erro |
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
- Auditoria persistida.
- Gestão de sessões/usuários (o projeto é pessoal e local).

Esses itens entram junto com a capacidade de execução — nunca depois dela.
