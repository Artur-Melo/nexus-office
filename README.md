# Nexus Office

> Escritório digital pessoal para gerenciamento e orquestração de agentes de IA.

O **Nexus Office** é uma plataforma modular em que o usuário atua como **diretor** de um
escritório composto por agentes de IA especializados (programador, pesquisador, analista,
designer, assistente administrativo, supervisor). Esta é a **Fase 1 — Fundação**: estrutura,
documentação e o primeiro protótipo visual do módulo **Nexus HQ**.

> **Estado atual:** fundação do projeto. Nenhum agente, modelo ou automação está conectado.
> Toda informação quantitativa exibida na interface é **dados de demonstração** e está
> identificada como tal.

---

## Visão geral

| Item | Descrição |
| --- | --- |
| Nome | Nexus Office (`nexus-office`) |
| Local | `D:\MultiIA\nexus-office` |
| Fase | 1 — Fundação |
| Frontend | React + TypeScript + Vite (CSS próprio, sem framework de UI) |
| Backend | Python + FastAPI (esqueleto de API, sem lógica de negócio) |
| Banco | SQLite (planejado, ainda não implementado) |
| Modelos | 9Router (nuvem) e Ollama (local) — apenas planejados |
| Automação | n8n e mecanismos próprios — apenas planejados |

## Estrutura do repositório

```
nexus-office/
├── frontend/          # Aplicação React + TypeScript + Vite
│   └── src/
│       ├── components/    # Layout, UI e ícones
│       ├── config/        # Navegação e metadados dos módulos
│       ├── data/          # Dados de demonstração (claramente marcados)
│       ├── lib/           # Utilitários (roteador por hash)
│       ├── pages/         # Nexus HQ + telas iniciais dos demais módulos
│       └── styles/        # Design tokens e estilos globais
├── backend/           # API Python (FastAPI) — esqueleto
│   └── app/
│       ├── api/           # Rotas HTTP
│       ├── core/          # Configuração
│       └── db/            # Ponto de extensão para persistência (SQLite)
├── docs/              # Documentação do projeto
├── scripts/           # Scripts de apoio para Windows/PowerShell
├── .env.example       # Modelo de variáveis de ambiente (sem credenciais)
└── README.md
```

## Como executar

Pré-requisitos: **Node.js 20+**, **npm** e **Python 3.11+**.

### 1. Frontend

```powershell
cd D:\MultiIA\nexus-office\frontend
npm install
npm run dev
```

Acesse o endereço exibido no terminal (por padrão `http://localhost:5173`).

### 2. Backend

```powershell
cd D:\MultiIA\nexus-office\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Verificação: `GET http://127.0.0.1:8000/api/health` → `{"status": "ok", ...}`.

Documentação interativa (Swagger): `http://127.0.0.1:8000/docs`.

### 3. Scripts auxiliares

```powershell
# Instala dependências de frontend e backend
.\scripts\setup.ps1

# Sobe frontend e backend em janelas separadas
.\scripts\dev.ps1
```

## Documentação

- [01 — Visão geral](docs/01-visao-geral.md)
- [02 — Arquitetura planejada](docs/02-arquitetura.md)
- [03 — Módulos e responsabilidades](docs/03-modulos.md)
- [04 — Comunicação entre agentes](docs/04-comunicacao-agentes.md)
- [05 — Modelos locais e na nuvem](docs/05-modelos-locais-e-nuvem.md)
- [06 — Segurança e permissões](docs/06-seguranca-permissoes.md)
- [07 — Roadmap](docs/07-roadmap.md)

## Segurança

- Nenhuma credencial é versionada. Use `.env` (ignorado pelo Git) a partir de `.env.example`.
- O backend escuta apenas em `127.0.0.1` por padrão (uso local).
- Nenhuma ferramenta executa comandos ou acessa modelos nesta fase.
- Antes de qualquer commit, revise o que será versionado (`git status`, `git diff --staged`).

## Licença

Projeto pessoal. Todos os direitos reservados.
