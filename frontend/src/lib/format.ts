import type { AgentStatus, ExecutionStatus, ProjectStatus } from '../types/api'
import type { BadgeTone } from '../components/ui'

export const PROJECT_STATUS: Record<ProjectStatus, { label: string; tone: BadgeTone }> = {
  planning: { label: 'Planejamento', tone: 'muted' },
  active: { label: 'Em andamento', tone: 'info' },
  on_hold: { label: 'Em espera', tone: 'warning' },
  completed: { label: 'Concluído', tone: 'success' },
}

export const AGENT_STATUS: Record<AgentStatus, { label: string; tone: BadgeTone }> = {
  active: { label: 'Ativo', tone: 'success' },
  paused: { label: 'Pausado', tone: 'warning' },
  configuring: { label: 'Em configuração', tone: 'violet' },
}

export const EXECUTION_STATUS: Record<ExecutionStatus, { label: string; tone: BadgeTone }> = {
  running: { label: 'Em execução', tone: 'info' },
  succeeded: { label: 'Concluída', tone: 'success' },
  failed: { label: 'Falhou', tone: 'warning' },
  timeout: { label: 'Tempo esgotado', tone: 'violet' },
}

const dateFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
})

const dateTimeFormatter = new Intl.DateTimeFormat('pt-BR', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function formatDate(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : dateFormatter.format(date)
}

export function formatDateTime(iso: string): string {
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? '—' : dateTimeFormatter.format(date)
}

/** Apresenta latência em ms ou segundos, sem inventar precisão. */
export function formatLatency(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  if (value < 1000) return `${value} ms`
  return `${(value / 1000).toFixed(2)} s`
}

/** Apresenta contagem de tokens; ausência de uso é explicitamente "—". */
export function formatTokens(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  return new Intl.NumberFormat('pt-BR').format(value)
}

/** Reduz um contexto em número de tokens para leitura rápida (ex.: 128k). */
export function formatContext(value: number | null | undefined): string {
  if (value === null || value === undefined) return '—'
  if (value >= 1000) {
    const thousands = value / 1000
    return `${Number.isInteger(thousands) ? thousands : thousands.toFixed(1)}k`
  }
  return String(value)
}

const relativeFormatter = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'auto' })

/** Tempo relativo curto para a atividade recente (ex.: "há 5 minutos"). */
export function relativeTime(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  const diffSeconds = Math.round((date.getTime() - Date.now()) / 1000)
  const abs = Math.abs(diffSeconds)

  if (abs < 60) return 'agora mesmo'
  if (abs < 3600) return relativeFormatter.format(Math.round(diffSeconds / 60), 'minute')
  if (abs < 86400) return relativeFormatter.format(Math.round(diffSeconds / 3600), 'hour')
  if (abs < 2592000) return relativeFormatter.format(Math.round(diffSeconds / 86400), 'day')
  return formatDate(iso)
}
