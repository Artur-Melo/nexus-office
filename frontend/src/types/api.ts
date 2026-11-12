/**
 * Contratos da API (espelham os schemas Pydantic do backend).
 * O backend é a autoridade de validação; estes tipos existem para segurança
 * de desenvolvimento no frontend.
 */

export type ProjectStatus = 'planning' | 'active' | 'on_hold' | 'completed'

export type AgentStatus = 'active' | 'paused' | 'configuring'

export interface Project {
  id: number
  name: string
  description: string
  status: ProjectStatus
  created_at: string
  updated_at: string
}

export interface ProjectInput {
  name: string
  description: string
  status: ProjectStatus
}

export interface ProjectFilters {
  status?: ProjectStatus
  q?: string
}

export interface Agent {
  id: number
  name: string
  role: string
  description: string
  preferred_model: string
  status: AgentStatus
  created_at: string
  updated_at: string
}

export interface AgentInput {
  name: string
  role: string
  description: string
  preferred_model: string
  status: AgentStatus
}

export interface AgentFilters {
  status?: AgentStatus
  q?: string
}

export interface ActivityEvent {
  id: number
  kind: string
  entity_type: 'project' | 'agent'
  entity_id: number | null
  message: string
  created_at: string
}

export interface AgentSummary {
  total: number
  active: number
  paused: number
  configuring: number
}

export interface ProjectSummary {
  total: number
  active: number
  completed: number
}

export interface HqSummary {
  agents: AgentSummary
  projects: ProjectSummary
  recent_activity: ActivityEvent[]
}

export interface HealthResponse {
  status: 'ok' | 'degraded'
  service: string
  version: string
  environment: string
  demo_mode: boolean
  phase: string
  dependencies: Record<string, string>
}

export interface FieldError {
  field: string
  message: string
}
