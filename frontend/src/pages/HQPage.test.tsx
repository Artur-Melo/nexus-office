import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HQPage } from './HQPage'
import { hqApi, integrationApi, projectsApi } from '../lib/api'
import type { HqSummary, IntegrationStatus, Project } from '../types/api'

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>()
  return {
    ...actual,
    hqApi: { summary: vi.fn() },
    integrationApi: {
      status: vi.fn(),
      saveConfig: vi.fn(),
      test: vi.fn(),
    },
    projectsApi: {
      list: vi.fn(),
      get: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    },
  }
})

const EMPTY_SUMMARY: HqSummary = {
  agents: { total: 0, active: 0, paused: 0, configuring: 0 },
  projects: { total: 0, active: 0, completed: 0 },
  executions: { total: 0, succeeded: 0, failed: 0, timeout: 0 },
  recent_activity: [],
  recent_executions: [],
}

const INTEGRATION: IntegrationStatus = {
  base_url: 'http://127.0.0.1:20128/v1',
  allow_remote: false,
  key_configured: true,
  key_source: 'credential_manager',
  storage_backend: 'Windows Credential Manager',
  can_store_key: true,
  connected: true,
  latency_ms: 12,
  model_count: 424,
  error_code: null,
  error_message: null,
}

const ACTIVE_PROJECT: Project = {
  id: 1,
  name: 'Portal 2026',
  description: 'Reestruturar o portal institucional.',
  status: 'active',
  created_at: '2026-11-10T10:00:00Z',
  updated_at: '2026-11-11T12:00:00Z',
}

const FILLED_SUMMARY: HqSummary = {
  agents: { total: 2, active: 1, paused: 1, configuring: 0 },
  projects: { total: 3, active: 2, completed: 1 },
  executions: { total: 3, succeeded: 2, failed: 0, timeout: 1 },
  recent_activity: [
    {
      id: 9,
      kind: 'project.created',
      entity_type: 'project',
      entity_id: 1,
      message: 'Projeto "Portal 2026" criado.',
      created_at: new Date().toISOString(),
    },
    {
      id: 10,
      kind: 'execution.succeeded',
      entity_type: 'execution',
      entity_id: 12,
      message: 'Execução #12 concluída por "Helena" com deepseek-v4.1-flash-free.',
      created_at: new Date().toISOString(),
    },
  ],
  recent_executions: [
    {
      id: 12,
      agent_name: 'Helena',
      status: 'succeeded',
      model_requested: 'arsenal',
      model_resolved: 'deepseek-v4.1-flash-free',
      created_at: new Date().toISOString(),
    },
    {
      id: 11,
      agent_name: 'Beto',
      status: 'timeout',
      model_requested: 'arsenal',
      model_resolved: null,
      created_at: new Date().toISOString(),
    },
  ],
}

beforeEach(() => {
  vi.mocked(hqApi.summary).mockReset()
  vi.mocked(projectsApi.list).mockReset()
  vi.mocked(integrationApi.status).mockReset()
  vi.mocked(integrationApi.status).mockResolvedValue(INTEGRATION)
})

describe('Nexus HQ', () => {
  it('exibe contadores zerados e estados vazios sem inventar atividade', async () => {
    vi.mocked(hqApi.summary).mockResolvedValue(EMPTY_SUMMARY)
    vi.mocked(projectsApi.list).mockResolvedValue([])

    render(<HQPage onNavigate={vi.fn()} />)

    expect(await screen.findByText('Nenhum projeto em andamento no momento.')).toBeInTheDocument()
    expect(screen.getByText('Nenhuma atividade registrada ainda.')).toBeInTheDocument()
    expect(screen.getByText('Nenhuma execução registrada ainda.')).toBeInTheDocument()
    expect(screen.getAllByText('0')).toHaveLength(8)
    expect(projectsApi.list).toHaveBeenCalledWith({ status: 'active' })
  })

  it('mostra indicadores, projeto ativo, execuções e integração real', async () => {
    vi.mocked(hqApi.summary).mockResolvedValue(FILLED_SUMMARY)
    vi.mocked(projectsApi.list).mockResolvedValue([ACTIVE_PROJECT])

    render(<HQPage onNavigate={vi.fn()} />)

    expect(await screen.findByText('Portal 2026')).toBeInTheDocument()
    expect(screen.getByText('Projeto "Portal 2026" criado.')).toBeInTheDocument()
    expect(screen.getByText('Execuções realizadas')).toBeInTheDocument()
    expect(screen.getByText('Timeouts')).toBeInTheDocument()
    expect(screen.getAllByText('deepseek-v4.1-flash-free').length).toBeGreaterThan(0)
    expect(screen.getByText('Conectado')).toBeInTheDocument()
    expect(screen.getByText(/424 modelos disponíveis/)).toBeInTheDocument()
    expect(screen.queryByText('Nenhuma atividade registrada ainda.')).not.toBeInTheDocument()
    expect(screen.queryByText('Nenhuma execução registrada ainda.')).not.toBeInTheDocument()
  })

  it('mostra erro de carregamento quando a API falha', async () => {
    vi.mocked(hqApi.summary).mockRejectedValue(new Error('Falha de conexão simulada.'))
    vi.mocked(projectsApi.list).mockResolvedValue([])

    render(<HQPage onNavigate={vi.fn()} />)

    expect(await screen.findByText('Não foi possível carregar o painel')).toBeInTheDocument()
    expect(screen.getByText('Falha de conexão simulada.')).toBeInTheDocument()
  })
})
