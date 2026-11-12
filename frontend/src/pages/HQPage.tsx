import { MODULES } from '../config/navigation'
import { PROVIDER_REFERENCES } from '../config/providers'
import { Badge, Button, Card, CardHeader, SectionHeading } from '../components/ui'
import type { BadgeTone } from '../components/ui'
import { StatCard } from '../components/StatCard'
import { ModuleCard } from '../components/ModuleCard'
import { Icon } from '../components/icons'
import { useApiQuery } from '../hooks/useApiQuery'
import { hqApi, integrationApi, projectsApi } from '../lib/api'
import { EXECUTION_STATUS, PROJECT_STATUS, formatDateTime, relativeTime } from '../lib/format'
import type { ActivityEvent } from '../types/api'

const ACTIVITY_TONE: Record<string, BadgeTone> = {
  'project.created': 'success',
  'project.updated': 'info',
  'project.deleted': 'warning',
  'agent.created': 'success',
  'agent.updated': 'info',
  'agent.deleted': 'warning',
  'integration.updated': 'info',
  'execution.succeeded': 'success',
  'execution.failed': 'warning',
  'execution.timeout': 'violet',
}

const ROADMAP = [
  {
    phase: 4,
    title: 'Workflows',
    detail: 'Editor visual de automações entre agentes.',
  },
  {
    phase: 5,
    title: 'Memória compartilhada',
    detail: 'Escopo, revisão e retenção definidos pelo diretor.',
  },
  {
    phase: 6,
    title: 'Automação externa',
    detail: 'Integração com n8n e permissões por ferramenta.',
  },
]

function greeting(): string {
  const hour = new Date().getHours()
  if (hour < 12) return 'Bom dia'
  if (hour < 18) return 'Boa tarde'
  return 'Boa noite'
}

function todayLabel(): string {
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  }).format(new Date())
  return formatted.charAt(0).toUpperCase() + formatted.slice(1)
}

function activityTone(event: ActivityEvent): BadgeTone {
  return ACTIVITY_TONE[event.kind] ?? 'info'
}

function entityLabel(event: ActivityEvent): string {
  switch (event.entity_type) {
    case 'project':
      return 'Projeto'
    case 'agent':
      return 'Agente'
    case 'execution':
      return 'Execução'
    case 'integration':
      return 'Integração'
    default:
      return 'Registro'
  }
}

interface HQPageProps {
  onNavigate: (path: string) => void
}

export function HQPage({ onNavigate }: HQPageProps) {
  const { data, loading, error, reload } = useApiQuery(
    async () => {
      const [summary, activeProjects, integration] = await Promise.all([
        hqApi.summary(),
        projectsApi.list({ status: 'active' }),
        integrationApi.status().catch(() => null),
      ])
      return { summary, activeProjects, integration }
    },
    [],
  )

  const otherModules = MODULES.filter((module) => module.key !== 'hq')
  const summary = data?.summary
  const activeProjects = data?.activeProjects ?? []
  const integration = data?.integration ?? null

  return (
    <div className="page page--hq">
      <section className="hero">
        <div className="hero__content">
          <span className="eyebrow">
            <Icon name="spark" size={14} />
            Painel do diretor
          </span>
          <h1 className="hero__title">{greeting()}, Diretor.</h1>
          <p className="hero__subtitle">
            O escritório persiste projetos e agentes, consulta o catálogo real do 9Router e executa
            tarefas por meio dele. Os indicadores e a atividade abaixo vêm do banco local — nada é
            inventado.
          </p>
          <div className="hero__actions">
            <Button
              variant="primary"
              onClick={() => onNavigate('/executions')}
              icon={<Icon name="terminal" size={16} />}
            >
              Executar tarefa
            </Button>
            <Button onClick={() => onNavigate('/agents')} icon={<Icon name="agents" size={16} />}>
              Ver quadro de agentes
            </Button>
          </div>
          <p className="hero__meta">{todayLabel()} · Fase 3 — Execução</p>
        </div>

        <div className="hero__aside">
          <div className="phase-card">
            <div className="phase-card__head">
              <span className="phase-card__label">Estado do escritório</span>
              <Badge tone="info">Fase 3</Badge>
            </div>
            <ul className="phase-list">
              <li className="phase-list__item is-done">
                <Icon name="check" size={14} />
                <span>Estrutura e repositório</span>
              </li>
              <li className="phase-list__item is-done">
                <Icon name="check" size={14} />
                <span>Banco SQLite com migrações</span>
              </li>
              <li className="phase-list__item is-done">
                <Icon name="check" size={14} />
                <span>CRUD de projetos e agentes</span>
              </li>
              <li className="phase-list__item is-done">
                <Icon name="check" size={14} />
                <span>Conexão segura com o 9Router</span>
              </li>
              <li className="phase-list__item is-done">
                <Icon name="check" size={14} />
                <span>Catálogo, execução e histórico</span>
              </li>
              <li className="phase-list__item">
                <Icon name="clock" size={14} />
                <span>Workflows visuais</span>
              </li>
            </ul>
            <p className="phase-card__foot">
              Próxima etapa: workflows visuais e orquestração entre agentes (Fase 4).
            </p>
          </div>
        </div>
      </section>

      <div className="notice" role="status">
        <span className="notice__icon">
          <Icon name="shield" size={16} />
        </span>
        <p>
          <strong>Dados reais e locais.</strong> Contadores e atividade são lidos do banco SQLite
          desta máquina. Chamadas de IA passam exclusivamente pelo backend e são registradas com
          modelo, status, uso e latência.
        </p>
      </div>

      {error ? (
        <Card className="error-state">
          <span className="error-state__icon">
            <Icon name="shield" size={22} />
          </span>
          <div>
            <h2 className="error-state__title">Não foi possível carregar o painel</h2>
            <p className="error-state__text">{error}</p>
          </div>
          <Button variant="primary" onClick={reload}>
            Tentar novamente
          </Button>
        </Card>
      ) : null}

      <section aria-labelledby="indicadores-title">
        <h2 id="indicadores-title" className="sr-only">
          Indicadores gerais
        </h2>
        <div className="kpi-grid">
          {loading && !summary ? (
            [0, 1, 2, 3, 4, 5, 6, 7].map((item) => (
              <div className="stat-card" key={item} aria-hidden="true">
                <span className="skeleton skeleton--avatar" />
                <span className="skeleton skeleton--short skeleton--value" />
                <span className="skeleton skeleton--medium" />
              </div>
            ))
          ) : summary ? (
            <>
              <StatCard
                label="Agentes cadastrados"
                value={summary.agents.total}
                hint={`${summary.agents.configuring} em configuração · ${summary.agents.paused} pausados`}
                icon="agents"
              />
              <StatCard
                label="Agentes ativos"
                value={summary.agents.active}
                hint="Configuração ativa. A execução é feita pela página Executions."
                icon="shield"
              />
              <StatCard
                label="Projetos cadastrados"
                value={summary.projects.total}
                hint={`${summary.projects.completed} concluídos`}
                icon="projects"
              />
              <StatCard
                label="Projetos em andamento"
                value={summary.projects.active}
                hint="Somente projetos com status Em andamento."
                icon="activity"
              />
              <StatCard
                label="Execuções realizadas"
                value={summary.executions.total}
                hint="Chamadas reais registradas no banco local."
                icon="terminal"
              />
              <StatCard
                label="Execuções bem-sucedidas"
                value={summary.executions.succeeded}
                hint="Respostas recebidas do 9Router."
                icon="check"
              />
              <StatCard
                label="Execuções com falha"
                value={summary.executions.failed}
                hint="Erros do provedor registrados e sanitizados."
                icon="shield"
              />
              <StatCard
                label="Timeouts"
                value={summary.executions.timeout}
                hint="Execuções encerradas pelo tempo limite."
                icon="clock"
              />
            </>
          ) : null}
        </div>
      </section>

      <div className="hq-grid">
        <Card>
          <CardHeader
            title="Projetos em andamento"
            description="Lidos diretamente do banco local"
            action={
              <Button onClick={() => onNavigate('/projects')} icon={<Icon name="arrowRight" size={15} />}>
                Ver projetos
              </Button>
            }
          />
          {loading && !data ? (
            <div className="skeleton-list" aria-hidden="true">
              <span className="skeleton skeleton--wide" />
              <span className="skeleton skeleton--medium" />
              <span className="skeleton skeleton--wide" />
            </div>
          ) : activeProjects.length === 0 ? (
            <div className="inline-empty">
              <Icon name="projects" size={22} />
              <p>Nenhum projeto em andamento no momento.</p>
              <Button onClick={() => onNavigate('/projects')} icon={<Icon name="plus" size={15} />}>
                Criar ou atualizar projeto
              </Button>
            </div>
          ) : (
            <ul className="project-mini-list">
              {activeProjects.map((project) => (
                <li className="project-mini" key={project.id}>
                  <button
                    type="button"
                    className="project-mini__main"
                    onClick={() => onNavigate('/projects')}
                  >
                    <span className="project-mini__name">{project.name}</span>
                    <span className="project-mini__description">
                      {project.description || 'Sem descrição.'}
                    </span>
                  </button>
                  <div className="project-mini__side">
                    <Badge tone={PROJECT_STATUS[project.status].tone} dot>
                      {PROJECT_STATUS[project.status].label}
                    </Badge>
                    <span className="project-mini__time">{formatDateTime(project.updated_at)}</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Atividade recente"
            description="Eventos reais registrados pelas operações no banco"
          />
          {loading && !data ? (
            <div className="skeleton-list" aria-hidden="true">
              <span className="skeleton skeleton--wide" />
              <span className="skeleton skeleton--wide" />
              <span className="skeleton skeleton--medium" />
            </div>
          ) : !summary || summary.recent_activity.length === 0 ? (
            <div className="inline-empty">
              <Icon name="activity" size={22} />
              <p>Nenhuma atividade registrada ainda.</p>
              <span className="inline-empty__hint">
                Criar, editar ou excluir projetos e agentes gera eventos reais aqui.
              </span>
            </div>
          ) : (
            <ol className="timeline">
              {summary.recent_activity.map((event) => (
                <li
                  className={`timeline__item timeline__item--${activityTone(event)}`}
                  key={event.id}
                >
                  <span className="timeline__marker" aria-hidden="true" />
                  <div className="timeline__body">
                    <p className="timeline__line">{event.message}</p>
                    <p className="timeline__detail">
                      {entityLabel(event)}
                      {event.entity_id ? ` #${event.entity_id}` : ''}
                    </p>
                  </div>
                  <span className="timeline__time">{relativeTime(event.created_at)}</span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Últimas execuções"
          description="Respostas reais do 9Router registradas no banco local"
          action={
            <Button
              onClick={() => onNavigate('/executions')}
              icon={<Icon name="arrowRight" size={15} />}
            >
              Abrir Executions
            </Button>
          }
        />
        {loading && !data ? (
          <div className="skeleton-list" aria-hidden="true">
            <span className="skeleton skeleton--wide" />
            <span className="skeleton skeleton--medium" />
            <span className="skeleton skeleton--wide" />
          </div>
        ) : !summary || summary.recent_executions.length === 0 ? (
          <div className="inline-empty">
            <Icon name="terminal" size={22} />
            <p>Nenhuma execução registrada ainda.</p>
            <span className="inline-empty__hint">
              As tarefas enviadas pela página Executions aparecem aqui com status, agente e modelo
              resolvido.
            </span>
            <Button variant="primary" onClick={() => onNavigate('/executions')}>
              Executar primeira tarefa
            </Button>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Execução</th>
                  <th scope="col">Agente</th>
                  <th scope="col">Status</th>
                  <th scope="col">Modelo resolvido</th>
                  <th scope="col">Quando</th>
                </tr>
              </thead>
              <tbody>
                {summary.recent_executions.map((execution) => (
                  <tr key={execution.id}>
                    <td>
                      <code>#{execution.id}</code>
                    </td>
                    <td>{execution.agent_name}</td>
                    <td>
                      <Badge tone={EXECUTION_STATUS[execution.status].tone} dot>
                        {EXECUTION_STATUS[execution.status].label}
                      </Badge>
                    </td>
                    <td>
                      <code>{execution.model_resolved ?? execution.model_requested}</code>
                    </td>
                    <td>{formatDateTime(execution.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="hq-grid">
        <Card>
          <CardHeader
            title="Integrações"
            description="Estado real do 9Router; demais referências ficam fora da Fase 3"
          />
          <ul className="provider-list">
            <li className="provider">
              <span className="provider__icon">
                <Icon name="cloud" size={17} />
              </span>
              <div className="provider__body">
                <div className="provider__name-row">
                  <span className="provider__name">9Router</span>
                  {!integration ? (
                    <Badge tone="muted">Não verificado</Badge>
                  ) : integration.connected ? (
                    <Badge tone="success" dot>
                      Conectado
                    </Badge>
                  ) : (
                    <Badge tone="warning" dot>
                      Indisponível
                    </Badge>
                  )}
                </div>
                <span className="provider__kind">Modelos na nuvem · única integração da Fase 3</span>
                <span className="provider__detail">
                  {!integration
                    ? 'Não foi possível consultar o estado da integração.'
                    : integration.connected
                      ? `${integration.model_count ?? 0} modelos disponíveis. Chave ${integration.key_configured ? 'configurada' : 'ausente'}.`
                      : integration.error_message ?? 'Conexão não verificada.'}
                </span>
              </div>
            </li>
            {PROVIDER_REFERENCES.filter((provider) => provider.id !== '9router').map((provider) => (
              <li className="provider" key={provider.id}>
                <span className="provider__icon">
                  <Icon name={provider.icon} size={17} />
                </span>
                <div className="provider__body">
                  <div className="provider__name-row">
                    <span className="provider__name">{provider.name}</span>
                    <Badge tone="muted">{provider.stateLabel}</Badge>
                  </div>
                  <span className="provider__kind">{provider.kind}</span>
                  <span className="provider__detail">{provider.detail}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="panel__footnote">
            A chave do 9Router fica no Windows Credential Manager ou em{' '}
            <code>NINEROUTER_API_KEY</code> no backend. Ela nunca é gravada no SQLite nem enviada ao
            navegador.
          </p>
        </Card>

        <Card>
          <CardHeader title="Próximas etapas" description="Planejamento após a Fase 3" />
          <ul className="next-list">
            {ROADMAP.map((step) => (
              <li className="next-item" key={step.phase}>
                <span className="next-item__phase">F{step.phase}</span>
                <div>
                  <p className="next-item__title">{step.title}</p>
                  <p className="next-item__detail">{step.detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="roadmap-note">
            <Icon name="activity" size={15} />
            <span>
              Roadmap completo em <code>docs/07-roadmap.md</code>
            </span>
          </div>
        </Card>
      </div>

      <section id="modulos" aria-labelledby="modulos-title">
        <SectionHeading
          title="Módulos do escritório"
          description="Cada módulo tem uma responsabilidade única e será entregue em fases."
        />
        <div className="module-grid">
          {otherModules.map((module) => (
            <ModuleCard key={module.key} module={module} />
          ))}
        </div>
      </section>
    </div>
  )
}
