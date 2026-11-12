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
  entity_type: 'project' | 'agent' | 'execution' | 'integration'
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

export interface ExecutionSummary {
  total: number
  succeeded: number
  failed: number
  timeout: number
}

export interface ExecutionBrief {
  id: number
  agent_name: string
  status: ExecutionStatus
  model_requested: string
  model_resolved: string | null
  created_at: string
}

export interface HqSummary {
  agents: AgentSummary
  projects: ProjectSummary
  executions: ExecutionSummary
  recent_activity: ActivityEvent[]
  recent_executions: ExecutionBrief[]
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

/* ------------------------------------------------------------------ */
/* Integração com o 9Router                                            */
/* ------------------------------------------------------------------ */

export type KeySource = 'credential_manager' | 'environment' | 'none'

/**
 * Estado da conexão. A chave nunca aparece aqui: apenas `key_configured`
 * e `key_source` informam se existe e de onde veio.
 */
export interface IntegrationStatus {
  base_url: string
  allow_remote: boolean
  key_configured: boolean
  key_source: KeySource
  storage_backend: string
  can_store_key: boolean
  connected: boolean
  latency_ms: number | null
  model_count: number | null
  error_code: string | null
  error_message: string | null
}

export interface IntegrationTestResult {
  ok: boolean
  latency_ms: number | null
  model_count: number | null
  error_code: string | null
  error_message: string | null
}

export interface IntegrationConfigInput {
  base_url: string
  allow_remote: boolean
  /** Enviada apenas no momento da gravação. Nunca retorna do backend. */
  api_key?: string
  clear_api_key?: boolean
}

/* ------------------------------------------------------------------ */
/* Catálogo de modelos                                                 */
/* ------------------------------------------------------------------ */

export interface ModelInfo {
  id: string
  owned_by: string
  is_combo: boolean
  context_length: number | null
  max_completion_tokens: number | null
  capabilities: Record<string, unknown> | null
}

export interface ModelCatalog {
  models: ModelInfo[]
  total: number
  fetched_at: string | null
  stale: boolean
  error_message: string | null
}

/* ------------------------------------------------------------------ */
/* Execuções                                                           */
/* ------------------------------------------------------------------ */

export type ExecutionStatus = 'running' | 'succeeded' | 'failed' | 'timeout'

export interface Execution {
  id: number
  agent_id: number | null
  project_id: number | null
  agent_name: string
  project_name: string | null
  status: ExecutionStatus
  model_requested: string
  model_resolved: string | null
  prompt: string
  response_text: string | null
  error_code: string | null
  error_message: string | null
  prompt_tokens: number | null
  completion_tokens: number | null
  total_tokens: number | null
  latency_ms: number | null
  started_at: string
  finished_at: string | null
  created_at: string
  updated_at: string
}

export interface ExecutionInput {
  agent_id: number
  project_id?: number
  prompt: string
  model?: string
}

export interface ExecutionFilters {
  agent_id?: number
  status?: ExecutionStatus
  limit?: number
}
