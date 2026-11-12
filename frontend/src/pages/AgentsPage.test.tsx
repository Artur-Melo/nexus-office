import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AgentsPage } from './AgentsPage'
import { ToastProvider } from '../components/ToastProvider'
import { agentsApi, modelsApi } from '../lib/api'
import type { Agent, ModelCatalog } from '../types/api'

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
    modelsApi: {
      list: vi.fn(),
      refresh: vi.fn(),
    },
  }
})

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
    {
      id: '9router/oc/deepseek-v4.1-flash-free',
      owned_by: '9router',
      is_combo: false,
      context_length: null,
      max_completion_tokens: null,
      capabilities: null,
    },
  ],
  total: 2,
  fetched_at: '2026-11-12T10:00:00Z',
  stale: false,
  error_message: null,
}

const AGENT: Agent = {
  id: 3,
  name: 'Helena',
  role: 'Pesquisadora',
  description: 'Levanta fontes e organiza referências.',
  preferred_model: '9router/oc/deepseek-v4.1-flash-free',
  status: 'active',
  created_at: '2026-11-10T10:00:00Z',
  updated_at: '2026-11-11T12:00:00Z',
}

function renderAgents() {
  return render(
    <ToastProvider>
      <AgentsPage />
    </ToastProvider>,
  )
}

beforeEach(() => {
  vi.mocked(agentsApi.list).mockReset()
  vi.mocked(agentsApi.create).mockReset()
  vi.mocked(agentsApi.update).mockReset()
  vi.mocked(agentsApi.remove).mockReset()
  vi.mocked(modelsApi.list).mockReset()
  vi.mocked(modelsApi.list).mockResolvedValue(CATALOG)
})

describe('Nexus Agents', () => {
  it('exibe estado vazio quando não há agentes', async () => {
    vi.mocked(agentsApi.list).mockResolvedValue([])
    renderAgents()

    expect(await screen.findByText('Nenhum agente cadastrado ainda.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Cadastrar primeiro agente' })).toBeInTheDocument()
  })

  it('exige nome e função antes de enviar', async () => {
    const user = userEvent.setup()
    vi.mocked(agentsApi.list).mockResolvedValue([])
    renderAgents()

    await user.click(await screen.findByRole('button', { name: 'Cadastrar primeiro agente' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Cadastrar agente' }))

    expect(await within(dialog).findByText('Informe o nome do agente.')).toBeInTheDocument()
    expect(await within(dialog).findByText('Informe a função ou especialidade.')).toBeInTheDocument()
    expect(agentsApi.create).not.toHaveBeenCalled()
  })

  it('cadastra um agente com modelo preferencial e status', async () => {
    const user = userEvent.setup()
    vi.mocked(agentsApi.list).mockResolvedValue([])
    vi.mocked(agentsApi.create).mockResolvedValue(AGENT)
    renderAgents()

    await user.click(await screen.findByRole('button', { name: 'Cadastrar primeiro agente' }))
    const dialog = await screen.findByRole('dialog')

    await user.type(within(dialog).getByLabelText(/Nome/), 'Helena')
    await user.type(within(dialog).getByLabelText(/Função ou especialidade/), 'Pesquisadora')
    await user.selectOptions(
      within(dialog).getByLabelText(/Modelo preferencial/),
      '9router/oc/deepseek-v4.1-flash-free',
    )
    await user.selectOptions(within(dialog).getByLabelText(/Status/), 'active')
    await user.click(within(dialog).getByRole('button', { name: 'Cadastrar agente' }))

    await waitFor(() =>
      expect(agentsApi.create).toHaveBeenCalledWith({
        name: 'Helena',
        role: 'Pesquisadora',
        description: '',
        preferred_model: '9router/oc/deepseek-v4.1-flash-free',
        status: 'active',
      }),
    )
    expect(await screen.findByText('Agente "Helena" cadastrado.')).toBeInTheDocument()
  })

  it('lista agentes reais e mostra detalhes sem simular execução', async () => {
    const user = userEvent.setup()
    vi.mocked(agentsApi.list).mockResolvedValue([AGENT])
    renderAgents()

    expect(await screen.findByText('Helena')).toBeInTheDocument()
    expect(screen.getByText('Pesquisadora')).toBeInTheDocument()
    const card = screen.getByText('Helena').closest('.agent-card') as HTMLElement
    expect(within(card).getByText('Ativo')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Detalhes' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(AGENT.preferred_model)).toBeInTheDocument()
    expect(
      within(dialog).getByText(/A execução real acontece na página Executions/),
    ).toBeInTheDocument()
  })

  it('exclui o agente somente após confirmação', async () => {
    const user = userEvent.setup()
    vi.mocked(agentsApi.list).mockResolvedValue([AGENT])
    vi.mocked(agentsApi.remove).mockResolvedValue(undefined)
    renderAgents()

    await user.click(await screen.findByRole('button', { name: 'Excluir' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    await waitFor(() => expect(agentsApi.remove).toHaveBeenCalledWith(3))
    expect(await screen.findByText('Agente "Helena" excluído.')).toBeInTheDocument()
  })
})
