import { HQ_ACTIVITIES, HQ_KPIS, HQ_TASKS, NEXT_STEPS, PROVIDERS, DEMO_NOTICE } from '../data/demo'
import type { TaskStatus } from '../data/demo'
import { MODULES } from '../config/navigation'
import { Badge, Button, Card, CardHeader, ProgressBar, SectionHeading } from '../components/ui'
import type { BadgeTone } from '../components/ui'
import { StatCard } from '../components/StatCard'
import { ModuleCard } from '../components/ModuleCard'
import { Icon } from '../components/icons'

const STATUS_TONE: Record<TaskStatus, BadgeTone> = {
  running: 'info',
  waiting: 'warning',
  scheduled: 'muted',
  done: 'success',
}

const PROVIDER_TONE = {
  'not-configured': 'warning',
  'not-installed': 'muted',
  'planned': 'violet',
  'not-connected': 'muted',
} as const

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

interface HQPageProps {
  onNavigate: (path: string) => void
}

export function HQPage({ onNavigate }: HQPageProps) {
  const plannedModules = MODULES.filter((module) => module.key !== 'hq')

  return (
    <div className="page page--hq">
      {/* Boas-vindas */}
      <section className="hero">
        <div className="hero__content">
          <span className="eyebrow">
            <Icon name="spark" size={14} />
            Painel do diretor
          </span>
          <h1 className="hero__title">{greeting()}, Diretor.</h1>
          <p className="hero__subtitle">
            Este é o Nexus Office em sua fundação. A estrutura está pronta e o escritório começa a
            ganhar forma — sem agentes ativos, sem conexões reais e sem execução automática.
          </p>
          <div className="hero__actions">
            <Button variant="primary" onClick={() => onNavigate('/projects')} icon={<Icon name="projects" size={16} />}>
              Abrir Nexus Projects
            </Button>
            <Button onClick={() => onNavigate('/agents')} icon={<Icon name="agents" size={16} />}>
              Ver quadro de agentes
            </Button>
          </div>
          <p className="hero__meta">{todayLabel()} · Fase 1 — Fundação</p>
        </div>

        <div className="hero__aside">
          <div className="phase-card">
            <div className="phase-card__head">
              <span className="phase-card__label">Estado do escritório</span>
              <Badge tone="violet">Fase 1</Badge>
            </div>
            <ul className="phase-list">
              <li className="phase-list__item is-done">
                <Icon name="check" size={14} />
                <span>Estrutura e repositório</span>
              </li>
              <li className="phase-list__item is-done">
                <Icon name="check" size={14} />
                <span>Documentação da arquitetura</span>
              </li>
              <li className="phase-list__item is-done">
                <Icon name="check" size={14} />
                <span>Protótipo visual do HQ</span>
              </li>
              <li className="phase-list__item">
                <Icon name="clock" size={14} />
                <span>Integrações de modelos</span>
              </li>
              <li className="phase-list__item">
                <Icon name="clock" size={14} />
                <span>Agentes em execução</span>
              </li>
            </ul>
            <p className="phase-card__foot">Próxima etapa: persistência e catálogo de modelos (Fase 2).</p>
          </div>
        </div>
      </section>

      {/* Aviso de dados fictícios */}
      <div className="notice" role="status">
        <span className="notice__icon">
          <Icon name="shield" size={16} />
        </span>
        <p>
          <strong>Dados de demonstração.</strong> {DEMO_NOTICE}
        </p>
      </div>

      {/* Indicadores */}
      <section aria-labelledby="indicadores-title">
        <h2 id="indicadores-title" className="sr-only">
          Indicadores gerais
        </h2>
        <div className="kpi-grid">
          {HQ_KPIS.map((kpi) => (
            <StatCard key={kpi.id} kpi={kpi} />
          ))}
        </div>
      </section>

      {/* Tarefas + provedores */}
      <div className="hq-grid">
        <Card>
          <CardHeader
            title="Tarefas em andamento"
            description="Visão ilustrativa do trabalho em curso no escritório"
            action={
              <Button onClick={() => onNavigate('/projects')} icon={<Icon name="arrowRight" size={15} />}>
                Ver projetos
              </Button>
            }
          />
          <ul className="task-list">
            {HQ_TASKS.map((task) => (
              <li className="task" key={task.id}>
                <div className="task__main">
                  <div className="task__title-row">
                    <span className="task__id">{task.id}</span>
                    <Badge tone={STATUS_TONE[task.status]} dot>
                      {task.statusLabel}
                    </Badge>
                  </div>
                  <p className="task__title">{task.title}</p>
                  <p className="task__meta">
                    <Icon name="agents" size={13} />
                    Agente {task.agent}
                    <span className="task__dot" aria-hidden="true">
                      ·
                    </span>
                    <Icon name="clock" size={13} />
                    {task.due}
                  </p>
                </div>
                <div className="task__progress">
                  <div className="task__progress-head">
                    <span>Progresso</span>
                    <strong>{task.progress}%</strong>
                  </div>
                  <ProgressBar value={task.progress} label={`Progresso da tarefa ${task.id}`} />
                </div>
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <CardHeader
            title="Provedores de IA"
            description="Status previsto — nada foi verificado ou conectado"
            action={
              <Button onClick={() => onNavigate('/models')} icon={<Icon name="arrowRight" size={15} />}>
                Models
              </Button>
            }
          />
          <ul className="provider-list">
            {PROVIDERS.map((provider) => (
              <li className="provider" key={provider.id}>
                <span className="provider__icon">
                  <Icon name={provider.icon} size={17} />
                </span>
                <div className="provider__body">
                  <div className="provider__name-row">
                    <span className="provider__name">{provider.name}</span>
                    <Badge tone={PROVIDER_TONE[provider.state]}>{provider.stateLabel}</Badge>
                  </div>
                  <span className="provider__kind">{provider.kind}</span>
                  <span className="provider__detail">{provider.detail}</span>
                </div>
              </li>
            ))}
          </ul>
          <p className="panel__footnote">
            Nenhuma credencial está configurada. As chaves ficarão apenas no backend, em arquivo
            <code> .env</code> ignorado pelo Git.
          </p>
        </Card>
      </div>

      {/* Atividades + próximos passos */}
      <div className="hq-grid">
        <Card>
          <CardHeader title="Atividade recente" description="Registro ilustrativo das últimas ações dos agentes" />
          <ol className="timeline">
            {HQ_ACTIVITIES.map((activity) => (
              <li className={`timeline__item timeline__item--${activity.tone}`} key={activity.id}>
                <span className="timeline__marker" aria-hidden="true" />
                <div className="timeline__body">
                  <p className="timeline__line">
                    <strong>{activity.agent}</strong> {activity.action}
                  </p>
                  <p className="timeline__detail">{activity.detail}</p>
                </div>
                <span className="timeline__time">{activity.time}</span>
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <CardHeader title="Próximos passos" description="O que a fundação habilita em seguida" />
          <ul className="next-list">
            {NEXT_STEPS.map((step) => (
              <li className="next-item" key={step.id}>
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
            <span>Roadmap completo em <code>docs/07-roadmap.md</code></span>
          </div>
        </Card>
      </div>

      {/* Módulos */}
      <section id="modulos" aria-labelledby="modulos-title">
        <SectionHeading
          title="Módulos do escritório"
          description="Cada módulo tem uma responsabilidade única e será entregue em fases."
        />
        <div className="module-grid">
          {plannedModules.map((module) => (
            <ModuleCard key={module.key} module={module} />
          ))}
        </div>
      </section>
    </div>
  )
}
