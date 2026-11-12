import type { IconName } from './icons'
import { Icon } from './icons'

interface StatCardProps {
  label: string
  value: number | string
  hint: string
  icon: IconName
}

/** Indicador do HQ. Recebe apenas valores reais vindos da API. */
export function StatCard({ label, value, hint, icon }: StatCardProps) {
  return (
    <article className="stat-card">
      <div className="stat-card__top">
        <span className="stat-card__icon">
          <Icon name={icon} size={18} />
        </span>
      </div>
      <p className="stat-card__value">{value}</p>
      <p className="stat-card__label">{label}</p>
      <p className="stat-card__hint">{hint}</p>
    </article>
  )
}
