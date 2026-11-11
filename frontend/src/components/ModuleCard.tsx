import type { ModuleMeta } from '../config/navigation'
import { Icon } from './icons'

interface ModuleCardProps {
  module: ModuleMeta
}

export function ModuleCard({ module }: ModuleCardProps) {
  const href = module.path === '/' ? '#/' : `#${module.path}`
  return (
    <a className="module-card" href={href}>
      <div className="module-card__head">
        <span className="module-card__icon">
          <Icon name={module.icon} size={19} />
        </span>
        <span className={`tag ${module.status === 'available' ? 'tag--live' : 'tag--planned'}`}>
          {module.status === 'available' ? 'Disponível' : `Fase ${module.phase}`}
        </span>
      </div>
      <h3 className="module-card__title">{module.label}</h3>
      <p className="module-card__description">{module.description}</p>
      <span className="module-card__link">
        {module.status === 'available' ? 'Abrir módulo' : 'Ver estado inicial'}
        <Icon name="arrowRight" size={15} />
      </span>
    </a>
  )
}
