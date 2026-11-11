import type { Kpi } from '../data/demo'
import { Icon } from './icons'

/** Cartão de indicador do HQ. O selo "demo" é obrigatório nesta fase. */
export function StatCard({ kpi }: { kpi: Kpi }) {
  return (
    <article className="stat-card">
      <div className="stat-card__top">
        <span className="stat-card__icon">
          <Icon name={kpi.icon} size={18} />
        </span>
        <span className="tag tag--demo" title="Valor ilustrativo">
          demo
        </span>
      </div>
      <p className="stat-card__value">{kpi.value}</p>
      <p className="stat-card__label">{kpi.label}</p>
      <p className="stat-card__hint">{kpi.hint}</p>
    </article>
  )
}
