import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ExecutionsPage } from './ExecutionsPage'
import { ToastProvider } from '../components/ToastProvider'
import { agentsApi, executionsApi, modelsApi, projectsApi } from '../lib/api'
import type { Agent, Execution, ModelCatalog, Project } from '../types/api'

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>()
  return {
    ...actual,
    agentsApi: {
      list: vi.fn(),
      get: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    },
    projectsApi: {
      list: vi.fn(),
      get: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    },
    modelsApi: {
      list: vi.fn(),
      refresh: vi.fn(),
    },
    executionsApi: {
      list: vi.fn(),
      get: vi.fn(),
      create: vi.fn(),
    },
  }
})

const AGENT: Agent = {
  id: 3,
  name: 'Helena',
  role: 'Pesquisadora',
  description: 'Levanta fontes.',
  preferred_model: '',
  status: 'active',
  created_at: '2026-11-10T10:00:00Z',
  updated_at: '2026-11-11T12:00:00Z',
}

const AGENT_WITH_MODEL: Agent = { ...AGENT, preferred_model: 'arsenal' }

const PROJECT: Project = {
  id: 7,
  name: 'Portal 2026',
  description: '',
  status: 'active',
  created_at: '2026-11-10T10:00:00Z',
  updated_at: '2026-11-11T12:00:00Z',
}

const CATALOG: ModelCatalog = {
  models: [
    {
      id: 'arsenal',
      owned_by: 'combo',
      is_combo: true,
      context_length: 128000,
      max_completion_tokens: 64000,
      capabilities: { tools: true },
    },
  ],
  total: 1,
  fetched_at: '2026-11-12T10:00:00Z',
  stale: false,
  error_message: null,
}

const SUCCEEDED: Execution = {
  id: 12,
  agent_id: 3,
  project_id: 7,
  agent_name: 'Helena',
  project_name: 'Portal 2026',
  status: 'succeeded',
  model_requested: 'arsenal',
  model_resolved: 'deepseek-v4.1-flash-free',
  prompt: 'Responda OK.',
  response_text: 'OK',
  error_code: null,
  error_message: null,
  prompt_tokens: 960,
  completion_tokens: 3,
  total_tokens: 963,
  latency_ms: 1700,
  started_at: '2026-11-12T10:00:00Z',
  finished_at: '2026-11-12T10:00:02Z',
  created_at: '2026-11-12T10:00:00Z',
  updated_at: '2026-11-12T10:00:02Z',
}

const FAILED: Execution = {
  ...SUCCEEDED,
  id: 13,
  status: 'failed',
  model_resolved: null,
  response_text: null,
  error_code: 'ninerouter_rejected',
  error_message: 'O 9Router recusou a requisição (HTTP 400).',
  prompt_tokens: null,
  completion_tokens: null,
  total_tokens: null,
}

function renderExecutions() {
  return render(
    <ToastProvider>
      <ExecutionsPage onNavigate={vi.fn()} />
    </ToastProvider>,
  )
}

async function fillForm(
  user: ReturnType<typeof userEvent.setup>,
  { model = 'arsenal', prompt = 'Responda OK.' } = {},
) {
  await screen.findByLabelText(/Agente/)
  await user.selectOptions(screen.getByLabelText(/Agente/), '3')
  await user.selectOptions(screen.getByLabelText(/Projeto/), '7')
  if (model) {
    await user.selectOptions(screen.getByLabelText(/Modelo/), model)
  }
  await user.type(screen.getByLabelText(/Tarefa/), prompt)
}

beforeEach(() => {
  vi.mocked(agentsApi.list).mockReset()
  vi.mocked(projectsApi.list).mockReset()
  vi.mocked(modelsApi.list).mockReset()
  vi.mocked(executionsApi.list).mockReset()
  vi.mocked(executionsApi.create).mockReset()

  vi.mocked(agentsApi.list).mockResolvedValue([AGENT])
  vi.mocked(projectsApi.list).mockResolvedValue([PROJECT])
  vi.mocked(modelsApi.list).mockResolvedValue(CATALOG)
  vi.mocked(executionsApi.list).mockResolvedValue([])
})

describe('Nexus Executions', () => {
  it('exibe estados vazios quando não há agentes nem histórico', async () => {
    vi.mocked(agentsApi.list).mockResolvedValue([])
    renderExecutions()

    expect(await screen.findByText('Nenhum agente cadastrado.')).toBeInTheDocument()
    expect(await screen.findByText(/Nenhuma execução registrada/)).toBeInTheDocument()
    expect(screen.getByText('Nenhuma execução nesta sessão.')).toBeInTheDocument()
  })

  it('executa a tarefa, mostra modelo resolvido, tokens, latência e recarrega o histórico', async () => {
    const user = userEvent.setup()
    vi.mocked(executionsApi.list)
      .mockResolvedValueOnce([])
      .mockResolvedValue([SUCCEEDED])
    vi.mocked(executionsApi.create).mockResolvedValue(SUCCEEDED)
    renderExecutions()

    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Executar tarefa' }))

    await waitFor(() =>
      expect(executionsApi.create).toHaveBeenCalledWith({
        agent_id: 3,
        project_id: 7,
        prompt: 'Responda OK.',
        model: 'arsenal',
      }),
    )
    expect(await screen.findByText('OK')).toBeInTheDocument()
    expect(screen.getAllByText('deepseek-v4.1-flash-free').length).toBeGreaterThan(0)
    expect(screen.getByText('arsenal')).toBeInTheDocument()
    expect(screen.getByText(/963 total/)).toBeInTheDocument()
    expect(screen.getAllByText('1.70 s').length).toBeGreaterThan(0)
    expect(await screen.findByText('#12')).toBeInTheDocument()
    expect(executionsApi.list).toHaveBeenCalledTimes(2)
  })

  it('usa o modelo preferencial quando o campo de modelo fica vazio', async () => {
    const user = userEvent.setup()
    vi.mocked(agentsApi.list).mockResolvedValue([AGENT_WITH_MODEL])
    vi.mocked(executionsApi.create).mockResolvedValue(SUCCEEDED)
    renderExecutions()

    await fillForm(user, { model: '' })
    await user.click(screen.getByRole('button', { name: 'Executar tarefa' }))

    await waitFor(() => expect(executionsApi.create).toHaveBeenCalledOnce())
    const input = vi.mocked(executionsApi.create).mock.calls[0]![0]
    expect(input.agent_id).toBe(3)
    expect(input.model).toBeUndefined()
  })

  it('impede executar sem modelo quando o agente não tem preferencial', async () => {
    const user = userEvent.setup()
    renderExecutions()

    await fillForm(user, { model: '' })
    await user.click(screen.getByRole('button', { name: 'Executar tarefa' }))

    expect(
      await screen.findByText(
        /Este agente não tem modelo preferencial. Selecione um modelo para esta execução./,
      ),
    ).toBeInTheDocument()
    expect(executionsApi.create).not.toHaveBeenCalled()
  })

  it('mostra falha do provedor com mensagem sanitizada', async () => {
    const user = userEvent.setup()
    vi.mocked(executionsApi.create).mockResolvedValue(FAILED)
    renderExecutions()

    await fillForm(user)
    await user.click(screen.getByRole('button', { name: 'Executar tarefa' }))

    expect(await screen.findByText('A execução falhou.')).toBeInTheDocument()
    expect(screen.getByText('O 9Router recusou a requisição (HTTP 400).')).toBeInTheDocument()
    expect(screen.queryByText('OK')).not.toBeInTheDocument()
  })

  it('impede submissões duplicadas durante o envio', async () => {
    const user = userEvent.setup()
    let release: ((value: Execution) => void) | undefined
    vi.mocked(executionsApi.create).mockImplementation(
      () =>
        new Promise<Execution>((resolve) => {
          release = resolve
        }),
    )
    renderExecutions()

    await fillForm(user)
    const button = screen.getByRole('button', { name: 'Executar tarefa' })
    await user.click(button)

    expect(await screen.findByRole('button', { name: 'Executando...' })).toBeDisabled()
    await user.click(screen.getByRole('button', { name: 'Executando...' }))
    expect(executionsApi.create).toHaveBeenCalledOnce()

    release?.(SUCCEEDED)
    await waitFor(() => expect(screen.getByText('OK')).toBeInTheDocument())
  })
})
