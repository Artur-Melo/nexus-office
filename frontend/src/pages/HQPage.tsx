import { MODULES } from '../config/navigation'
import { PROVIDER_REFERENCES } from '../config/providers'
import { Badge, Button, Card, CardHeader, SectionHeading } from '../components/ui'
import type { BadgeTone } from '../components/ui'
import { StatCard } from '../components/StatCard'
import { ModuleCard } from '../components/ModuleCard'
import { Icon } from '../components/icons'
import { useApiQuery } from '../hooks/useApiQuery'
import { hqApi, projectsApi } from '../lib/api'
import { PROJECT_STATUS, formatDateTime, relativeTime } from '../lib/format'
import type { ActivityEvent } from '../types/api'

const ACTIVITY_TONE: Record<string, BadgeTone> = {
  'project.created': 'success',
  'project.updated': 'info',
  'project.deleted': 'warning',
  'agent.created': 'success',
  'agent.updated': 'info',
  'agent.deleted': 'warning',
}

const ROADMAP = [
  {
    phase: 3,
    title: 'Modelos e primeiro agente funcional',
    detail: 'Integração real com provedores, execução com aprovação e registro auditável.',
  },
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

interface HQPageProps {
  onNavigate: (path: string) => void
}

export function HQPage({ onNavigate }: HQPageProps) {
  const { data, loading, error, reload } = useApiQuery(
    async () => {
      const [summary, activeProjects] = await Promise.all([
        hqApi.summary(),
        projectsApi.list({ status: 'active' }),
      ])
      return { summary, activeProjects }
    },
    [],
  )

  const otherModules = MODULES.filter((module) => module.key !== 'hq')
  const summary = data?.summary
  const activeProjects = data?.activeProjects ?? []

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
            O escritório agora persiste projetos e agentes em um banco SQLite local. Os indicadores
            e a atividade abaixo vêm do banco real — nada é inventado e nenhum agente é executado.
          </p>
          <div className="hero__actions">
            <Button
              variant="primary"
              onClick={() => onNavigate('/projects')}
              icon={<Icon name="projects" size={16} />}
            >
              Abrir Nexus Projects
            </Button>
            <Button onClick={() => onNavigate('/agents')} icon={<Icon name="agents" size={16} />}>
              Ver quadro de agentes
            </Button>
          </div>
          <p className="hero__meta">{todayLabel()} · Fase 2 — Persistência</p>
        </div>

        <div className="hero__aside">
          <div className="phase-card">
            <div className="phase-card__head">
              <span className="phase-card__label">Estado do escritório</span>
              <Badge tone="info">Fase 2</Badge>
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
                <span>API integrada ao painel</span>
              </li>
              <li className="phase-list__item">
                <Icon name="clock" size={14} />
                <span>Integração com modelos</span>
              </li>
              <li className="phase-list__item">
                <Icon name="clock" size={14} />
                <span>Agentes em execução</span>
              </li>
            </ul>
            <p className="phase-card__foot">
              Próxima etapa: integração com modelos e primeiro agente funcional (Fase 3).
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
          desta máquina. Nenhum provedor externo está conectado e nenhuma ação é simulada.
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
            [0, 1, 2, 3].map((item) => (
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
                hint="Configuração ativa. Nenhum agente é executado nesta fase."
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
                      {event.entity_type === 'project' ? 'Projeto' : 'Agente'}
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

      <div className="hq-grid">
        <Card>
          <CardHeader
            title="Integrações previstas"
            description="Referência de configuração — nada conectado ou verificado"
          />
          <ul className="provider-list">
            {PROVIDER_REFERENCES.map((provider) => (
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
            Nenhuma credencial está configurada. Chaves, quando existirem, ficam apenas no backend,
            em arquivo <code>.env</code> ignorado pelo Git.
          </p>
        </Card>

        <Card>
          <CardHeader title="Próximas etapas" description="Planejamento após a Fase 2" />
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
