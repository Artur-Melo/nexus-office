import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { HQPage } from './HQPage'
import { hqApi, projectsApi } from '../lib/api'
import type { HqSummary, Project } from '../types/api'

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>()
  return {
    ...actual,
    hqApi: { summary: vi.fn() },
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
  recent_activity: [],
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
  recent_activity: [
    {
      id: 9,
      kind: 'project.created',
      entity_type: 'project',
      entity_id: 1,
      message: 'Projeto "Portal 2026" criado.',
      created_at: new Date().toISOString(),
    },
  ],
}

beforeEach(() => {
  vi.mocked(hqApi.summary).mockReset()
  vi.mocked(projectsApi.list).mockReset()
})

describe('Nexus HQ', () => {
  it('exibe contadores zerados e estados vazios sem inventar atividade', async () => {
    vi.mocked(hqApi.summary).mockResolvedValue(EMPTY_SUMMARY)
    vi.mocked(projectsApi.list).mockResolvedValue([])

    render(<HQPage onNavigate={vi.fn()} />)

    expect(await screen.findByText('Nenhum projeto em andamento no momento.')).toBeInTheDocument()
    expect(screen.getByText('Nenhuma atividade registrada ainda.')).toBeInTheDocument()
    expect(screen.getAllByText('0')).toHaveLength(4)
    expect(projectsApi.list).toHaveBeenCalledWith({ status: 'active' })
  })

  it('mostra indicadores, projeto ativo e atividade real', async () => {
    vi.mocked(hqApi.summary).mockResolvedValue(FILLED_SUMMARY)
    vi.mocked(projectsApi.list).mockResolvedValue([ACTIVE_PROJECT])

    render(<HQPage onNavigate={vi.fn()} />)

    expect(await screen.findByText('Portal 2026')).toBeInTheDocument()
    expect(screen.getByText('Projeto "Portal 2026" criado.')).toBeInTheDocument()
    expect(screen.getAllByText('2')).toHaveLength(2)
    expect(screen.getByText('3')).toBeInTheDocument()
    expect(screen.queryByText('Nenhuma atividade registrada ainda.')).not.toBeInTheDocument()
  })

  it('mostra erro de carregamento quando a API falha', async () => {
    vi.mocked(hqApi.summary).mockRejectedValue(new Error('Falha de conexão simulada.'))
    vi.mocked(projectsApi.list).mockResolvedValue([])

    render(<HQPage onNavigate={vi.fn()} />)

    expect(await screen.findByText('Não foi possível carregar o painel')).toBeInTheDocument()
    expect(screen.getByText('Falha de conexão simulada.')).toBeInTheDocument()
  })
})
