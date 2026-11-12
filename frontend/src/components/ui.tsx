import type { ButtonHTMLAttributes, ReactNode } from 'react'

/* ------------------------------------------------------------------ */
/* Card / Panel                                                        */
/* ------------------------------------------------------------------ */

interface CardProps {
  children: ReactNode
  className?: string
  /** Destaque sutil de borda para o painel principal da tela. */
  elevated?: boolean
}

export function Card({ children, className, elevated = false }: CardProps) {
  return <div className={['panel', elevated ? 'panel--elevated' : '', className].filter(Boolean).join(' ')}>{children}</div>
}

interface CardHeaderProps {
  title: string
  description?: string
  action?: ReactNode
}

export function CardHeader({ title, description, action }: CardHeaderProps) {
  return (
    <div className="panel__header">
      <div>
        <h2 className="panel__title">{title}</h2>
        {description ? <p className="panel__description">{description}</p> : null}
      </div>
      {action ? <div className="panel__action">{action}</div> : null}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Badge                                                               */
/* ------------------------------------------------------------------ */

export type BadgeTone = 'neutral' | 'info' | 'success' | 'warning' | 'violet' | 'muted'

interface BadgeProps {
  children: ReactNode
  tone?: BadgeTone
  dot?: boolean
  className?: string
}

export function Badge({ children, tone = 'neutral', dot = false, className }: BadgeProps) {
  return (
    <span className={['badge', `badge--${tone}`, className].filter(Boolean).join(' ')}>
      {dot ? <span className="badge__dot" aria-hidden="true" /> : null}
      {children}
    </span>
  )
}

/* ------------------------------------------------------------------ */
/* Progress                                                            */
/* ------------------------------------------------------------------ */

interface ProgressBarProps {
  value: number
  label: string
}

export function ProgressBar({ value, label }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value))
  return (
    <div
      className="progress"
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
    >
      <span className="progress__fill" style={{ width: `${clamped}%` }} />
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Page header                                                         */
/* ------------------------------------------------------------------ */

interface PageHeaderProps {
  eyebrow: string
  title: string
  description: string
  badge?: ReactNode
  actions?: ReactNode
}

export function PageHeader({ eyebrow, title, description, badge, actions }: PageHeaderProps) {
  return (
    <header className="page-header">
      <div className="page-header__main">
        <span className="eyebrow">{eyebrow}</span>
        <div className="page-header__title-row">
          <h1 className="page-header__title">{title}</h1>
          {badge}
        </div>
        <p className="page-header__description">{description}</p>
      </div>
      {actions ? <div className="page-header__actions">{actions}</div> : null}
    </header>
  )
}

/* ------------------------------------------------------------------ */
/* Buttons                                                             */
/* ------------------------------------------------------------------ */

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger'
  icon?: ReactNode
}

export function Button({ variant = 'ghost', icon, children, className, ...rest }: ButtonProps) {
  return (
    <button className={['button', `button--${variant}`, className].filter(Boolean).join(' ')} {...rest}>
      {icon ? <span className="button__icon">{icon}</span> : null}
      <span>{children}</span>
    </button>
  )
}

/* ------------------------------------------------------------------ */
/* Section heading                                                     */
/* ------------------------------------------------------------------ */

interface SectionHeadingProps {
  title: string
  description?: string
  action?: ReactNode
}

export function SectionHeading({ title, description, action }: SectionHeadingProps) {
  return (
    <div className="section-heading">
      <div>
        <h2 className="section-heading__title">{title}</h2>
        {description ? <p className="section-heading__description">{description}</p> : null}
      </div>
      {action}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Empty state                                                         */
/* ------------------------------------------------------------------ */

interface EmptyStateProps {
  icon: ReactNode
  title: string
  description: string
  points: string[]
  footer: ReactNode
}

export function EmptyState({ icon, title, description, points, footer }: EmptyStateProps) {
  return (
    <Card className="empty-state" elevated>
      <div className="empty-state__icon" aria-hidden="true">
        {icon}
      </div>
      <h2 className="empty-state__title">{title}</h2>
      <p className="empty-state__description">{description}</p>
      <ul className="empty-state__list">
        {points.map((point) => (
          <li key={point} className="empty-state__item">
            <span className="empty-state__bullet" aria-hidden="true" />
            {point}
          </li>
        ))}
      </ul>
      <div className="empty-state__footer">{footer}</div>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/* Info row (Settings)                                                 */
/* ------------------------------------------------------------------ */

interface InfoRowProps {
  label: string
  value: ReactNode
  hint?: string
}

export function InfoRow({ label, value, hint }: InfoRowProps) {
  return (
    <div className="info-row">
      <div className="info-row__label">
        <span>{label}</span>
        {hint ? <span className="info-row__hint">{hint}</span> : null}
      </div>
      <div className="info-row__value">{value}</div>
    </div>
  )
}
