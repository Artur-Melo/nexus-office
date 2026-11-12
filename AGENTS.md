# AGENTS.md — instruções para sessões e agentes

Este arquivo vale para qualquer agente (OpenCode ou outro) que trabalhe no Nexus Office.
Leia antes de alterar qualquer arquivo.

## 1. Escopo do projeto

- Diretório exclusivo: `D:\MultiIA\nexus-office`.
- Não altere `D:\ProjetosIA`, `D:\ProjetosIA - Copia`, outros projetos, configurações
  globais do Windows ou do OpenCode.
- Não altere a instalação, a configuração, as credenciais nem os combos do 9Router. O Nexus
  fala com ele apenas como cliente, pela API.
- Não avance de fase sem autorização explícita do usuário.
- Estado atual: **Fase 3 — Execução concluída**. A Fase 4 não deve ser iniciada sem pedido
  explícito do usuário.

## 2. Idioma

- Comunicação com o usuário: **português brasileiro (pt-BR)**.
- Documentação, relatórios, mensagens de interface e comentários explicativos: pt-BR.
- Nomes de bibliotecas, identificadores, comandos, tipos e convenções de código:
  inglês quando fizer sentido técnico.
- Evite jargão desnecessário; explique decisões e motivos.

## 3. Modelo de IA e credenciais

- Use a configuração de modelo **já ativa no OpenCode**. Não troque de modelo, não altere
  o combo/roteamento do 9Router, não modifique configurações globais ou de outros agentes.
- A seleção e o fallback de modelos são responsabilidade do 9Router. O Nexus envia o modelo
  pedido e registra o modelo resolvido — **não reimplementa o fallback**.
- O **Arsenal** é apenas um modelo disponível (um combo do 9Router). Não administre os
  componentes dele.
- Nunca exponha, registre ou versione credenciais, chaves, tokens ou arquivos `.env`.
- A chave do 9Router fica no Windows Credential Manager (`keyring`) ou em
  `NINEROUTER_API_KEY` no ambiente do backend. Ela nunca vai para o SQLite, para a resposta
  da API, para o bundle do frontend ou para log.
- Se o modelo ativo falhar, informe o usuário; não reconfige o ambiente por conta própria.

## 4. Arquitetura obrigatória

Camadas do backend, de fora para dentro:

```
api (HTTP) → services (regras/transações) → repositories (SQL) → models (ORM)
```

- `app/api`: rotas, dependências e tradução de exceções. Não contém regra de negócio.
- `app/services`: regras, unicidade, transações e registro de atividade.
- `app/repositories`: única camada que monta consultas SQL.
- `app/models`: tabelas SQLAlchemy.
- `app/schemas`: contratos Pydantic de entrada/saída.
- `app/db`: engine, sessão, tipos e migrações.
- Frontend: `pages` compõem, `components` apresentam, `lib` não conhece React.
  `lib/api.ts` é o único cliente HTTP; não duplique regras de negócio no frontend.

Regras:
- Validação de dados é autoridade do backend. O frontend valida apenas UX.
- Erros padronizados: `{"error": {"code", "message", "details?"}}`.
- Nunca invente dados, atividades, conexões ou status de provedores.
- Toda atividade exibida deve vir de `activity_events`, gerada por operação real.

## 5. Banco de dados

- SQLite local em `data/nexus.db` (fora do Git).
- SQLAlchemy 2.x + Alembic. Migrações versionadas em `backend/alembic/versions/`.
- O startup da API aplica `upgrade head`; não use `create_all` em produção.
- Testes usam SQLite em memória e `create_app(run_migrations=False)`.
- Datas sempre em UTC (`app/db/types.py`).
- Não armazene credenciais de provedores no banco. A chave do 9Router fica no Credential
  Manager (`app/core/secrets.py`); `integration_settings` guarda apenas URL e permissões.
- Execuções preservam o histórico: `agent_id`/`project_id` usam `ON DELETE SET NULL` e o
  nome do agente/projeto é guardado como snapshot.

## 6. Comandos úteis (Windows/PowerShell)

```powershell
# Backend (a partir de backend/)
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000
.\.venv\Scripts\python.exe -m pytest

# Dependências (inclui pytest e httpx)
.\.venv\Scripts\python.exe -m pip install -r requirements-dev.txt

# Migrações
.\.venv\Scripts\alembic.exe upgrade head
.\.venv\Scripts\alembic.exe revision --autogenerate -m "descricao"

# Frontend (a partir de frontend/)
npm.cmd install
npm.cmd run dev
npm.cmd run typecheck
npm.cmd test
npm.cmd run build
```

Observações:
- Use `npm.cmd` no PowerShell deste ambiente.
- Git e GitHub CLI podem exigir caminho absoluto:
  `C:\Program Files\Git\cmd\git.exe` e `C:\Program Files\GitHub CLI\gh.exe`.
- Servidores de desenvolvimento: Vite em `http://127.0.0.1:5173` e API em
  `http://127.0.0.1:8000`.
- Antes de iniciar servidores, verifique se as portas já estão ocupadas para não criar
  processos duplicados.

## 7. Testes e validação

Não afirme que algo funciona sem executar. Antes de concluir uma etapa:

1. `pytest` no backend.
2. `npm.cmd run typecheck` no frontend.
3. `npm.cmd test` no frontend.
4. `npm.cmd run build` no frontend.
5. Validação de ponta a ponta com banco temporário quando houver mudança de API/CRUD.
6. Revisão de segurança: bind em loopback, CORS restrito, sem segredos, sem SQL concatenado.

Testes não devem depender do banco real nem deixar dados de teste nele.

## 8. Segurança

- Backend vinculado a `127.0.0.1` por padrão.
- CORS restrito às origens locais do Vite.
- Consultas parametrizadas via SQLAlchemy; nunca concatene SQL com entrada do usuário.
- Operações destrutivas exigem confirmação na interface.
- Erros 500 não expõem stack trace nem detalhes internos.
- `.env`, `data/`, `*.db`, `node_modules/`, `dist/` e caches não são versionados.
- Revisar `git status` e `git diff --staged` antes de commitar.

## 9. Git

- Trabalhe na branch `main`, salvo pedido contrário.
- Commits descritivos, em pt-BR, com escopo claro.
- Sincronize `origin/main` apenas se o histórico remoto estiver consistente.
- Nunca force push nem sobrescreva histórico remoto.
- Não faça commit de banco, `.env`, credenciais, caches ou artefatos de build.
- Preserve alterações locais não commitadas de sessões anteriores; não reverta sem
  entender a finalidade.

## 10. Limites da Fase 3 (não implementar ainda)

- Integração com Ollama ou qualquer IA local.
- Orquestração LangGraph e delegação entre agentes.
- Editor visual React Flow.
- Memória compartilhada.
- Execução de comandos pelo sistema.
- Roteamento automático entre modelos ou fallback próprio.
- Streaming, retry automático, fila e aprovação humana.
- Custo estimado em dinheiro.
- Sistema completo de permissões.

Esses itens pertencem às fases seguintes. A Fase 3 entrega integração real com o 9Router,
catálogo real, execução síncrona com histórico e painel HQ com dados reais.
