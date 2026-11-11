import type { ReactNode } from 'react'
import { findModule, type ModuleKey } from '../config/navigation'
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader } from './ui'
import { Icon } from './icons'

interface PlannedModuleProps {
  moduleKey: ModuleKey
  title: string
  description: string
  points: string[]
  asideTitle: string
  asideDescription?: string
  aside: ReactNode
  asideFootnote?: string
}

/**
 * Moldura comum das telas ainda não implementadas.
 * Deixa explícito — em título, selo e botão — que o módulo é planejado.
 */
export function PlannedModule({
  moduleKey,
  title,
  description,
  points,
  asideTitle,
  asideDescription,
  aside,
  asideFootnote,
}: PlannedModuleProps) {
  const meta = findModule(`/${moduleKey === 'hq' ? '' : moduleKey}`) ?? findModule('/agents')
  const phase = meta?.phase ?? 2

  return (
    <div className="page">
      <PageHeader
        eyebrow={meta?.label ?? 'Módulo'}
        title={title}
        description={description}
        badge={<Badge tone="violet">Planejado · Fase {phase}</Badge>}
      />

      <div className="planned-grid">
        <EmptyState
          icon={<Icon name={meta?.icon ?? 'inbox'} size={26} />}
          title="Nada por aqui ainda — de propósito."
          description="Este módulo faz parte da arquitetura planejada, mas ainda não possui dados, integrações ou ações funcionais. O estado vazio abaixo descreve o que será construído."
          points={points}
          footer={
            <>
              <Button variant="primary" disabled>
                Disponível na Fase {phase}
              </Button>
              <span className="empty-state__hint">Nenhuma funcionalidade simulada é apresentada como real.</span>
            </>
          }
        />

        <Card>
          <CardHeader title={asideTitle} description={asideDescription} />
          {aside}
          {asideFootnote ? <p className="panel__footnote">{asideFootnote}</p> : null}
        </Card>
      </div>
    </div>
  )
}
