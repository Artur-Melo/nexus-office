/**
 * Cliente HTTP centralizado.
 *
 * Decisões:
 * - Um único lugar normaliza erros (`ApiError`) e monta URLs.
 * - Nenhuma regra de negócio aqui: o backend valida e decide.
 * - Nenhum segredo: o frontend só conhece a URL base local.
 */

import type {
  Agent,
  AgentFilters,
  AgentInput,
  FieldError,
  HealthResponse,
  HqSummary,
  Project,
  ProjectFilters,
  ProjectInput,
} from '../types/api'

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000').replace(/\/$/, '')

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly details: FieldError[]

  constructor(status: number, code: string, message: string, details: FieldError[] = []) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

function buildQuery(params: Record<string, string | undefined>): string {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== '') {
      search.set(key, value)
    }
  }
  const query = search.toString()
  return query ? `?${query}` : ''
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE}${path}`, { ...init, headers })
  } catch {
    throw new ApiError(
      0,
      'network_error',
      'Não foi possível conectar à API local. Verifique se o backend está em execução.',
    )
  }

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    const body = payload as
      | { error?: { code?: string; message?: string; details?: FieldError[] } }
      | null
    const error = body?.error
    throw new ApiError(
      response.status,
      error?.code ?? `http_${response.status}`,
      error?.message ?? 'Não foi possível concluir a operação.',
      error?.details ?? [],
    )
  }

  return payload as T
}

export const projectsApi = {
  list(filters: ProjectFilters = {}): Promise<Project[]> {
    return request<Project[]>(
      `/api/projects${buildQuery({ status: filters.status, q: filters.q })}`,
    )
  },

  get(id: number): Promise<Project> {
    return request<Project>(`/api/projects/${id}`)
  },

  create(input: ProjectInput): Promise<Project> {
    return request<Project>('/api/projects', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  update(id: number, input: Partial<ProjectInput>): Promise<Project> {
    return request<Project>(`/api/projects/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },

  remove(id: number): Promise<void> {
    return request<void>(`/api/projects/${id}`, { method: 'DELETE' })
  },
}

export const agentsApi = {
  list(filters: AgentFilters = {}): Promise<Agent[]> {
    return request<Agent[]>(`/api/agents${buildQuery({ status: filters.status, q: filters.q })}`)
  },

  get(id: number): Promise<Agent> {
    return request<Agent>(`/api/agents/${id}`)
  },

  create(input: AgentInput): Promise<Agent> {
    return request<Agent>('/api/agents', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  update(id: number, input: Partial<AgentInput>): Promise<Agent> {
    return request<Agent>(`/api/agents/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },

  remove(id: number): Promise<void> {
    return request<void>(`/api/agents/${id}`, { method: 'DELETE' })
  },
}

export const hqApi = {
  summary(): Promise<HqSummary> {
    return request<HqSummary>('/api/hq/summary')
  },
}

export const systemApi = {
  health(): Promise<HealthResponse> {
    return request<HealthResponse>('/api/health')
  },
}

export function getApiBaseUrl(): string {
  return API_BASE
}

/** Extrai a mensagem mais útil de um erro desconhecido. */
export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Ocorreu um erro inesperado.'
}
