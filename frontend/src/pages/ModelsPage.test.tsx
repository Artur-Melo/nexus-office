import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ModelsPage } from './ModelsPage'
import { ToastProvider } from '../components/ToastProvider'
import { integrationApi, modelsApi } from '../lib/api'
import type { IntegrationStatus, ModelCatalog } from '../types/api'

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>()
  return {
    ...actual,
    integrationApi: {
      status: vi.fn(),
      saveConfig: vi.fn(),
      test: vi.fn(),
    },
    modelsApi: {
      list: vi.fn(),
      refresh: vi.fn(),
    },
  }
})

const STATUS: IntegrationStatus = {
  base_url: 'http://127.0.0.1:20128/v1',
  allow_remote: false,
  key_configured: true,
  key_source: 'credential_manager',
  storage_backend: 'Windows Credential Manager',
  can_store_key: true,
  connected: true,
  latency_ms: 18,
  model_count: 424,
  error_code: null,
  error_message: null,
}

const CATALOG: ModelCatalog = {
  models: [
    {
      id: 'arsenal',
      owned_by: 'combo',
      is_combo: true,
      context_length: 128000,
      max_completion_tokens: 64000,
      capabilities: { tools: true, reasoning: true, contextWindow: 128000 },
    },
    {
      id: 'gemini/gemini-3.6-flash',
      owned_by: 'gemini',
      is_combo: false,
      context_length: 32000,
      max_completion_tokens: null,
      capabilities: { vision: true },
    },
  ],
  total: 2,
  fetched_at: '2026-11-12T10:00:00Z',
  stale: false,
  error_message: null,
}

function renderModels() {
  return render(
    <ToastProvider>
      <ModelsPage />
    </ToastProvider>,
  )
}

beforeEach(() => {
  vi.mocked(integrationApi.status).mockReset()
  vi.mocked(integrationApi.saveConfig).mockReset()
  vi.mocked(integrationApi.test).mockReset()
  vi.mocked(modelsApi.list).mockReset()
  vi.mocked(modelsApi.refresh).mockReset()
  vi.mocked(integrationApi.status).mockResolvedValue(STATUS)
  vi.mocked(modelsApi.list).mockResolvedValue(CATALOG)
})

describe('Nexus Models', () => {
  it('mostra a conexão real e o catálogo com destaque para o Arsenal', async () => {
    renderModels()

    expect(await screen.findByText('arsenal')).toBeInTheDocument()
    expect(screen.getByText('Arsenal')).toBeInTheDocument()
    expect(screen.getByText('Combo')).toBeInTheDocument()
    expect(screen.getByText('gemini/gemini-3.6-flash')).toBeInTheDocument()
    expect(screen.getByText('424 modelos')).toBeInTheDocument()
    expect(screen.getAllByText('Windows Credential Manager').length).toBeGreaterThan(0)
    expect(screen.getByText('tools')).toBeInTheDocument()
    expect(screen.getByText('reasoning')).toBeInTheDocument()

    const arsenalRow = screen.getByText('arsenal').closest('tr')
    expect(arsenalRow).toHaveClass('model-row--highlight')
  })

  it('salva a configuração sem devolver nem exibir a chave', async () => {
    const user = userEvent.setup()
    vi.mocked(integrationApi.saveConfig).mockResolvedValue(STATUS)
    renderModels()

    const keyField = await screen.findByLabelText(/Nova API Key/)
    await user.type(keyField, 'segredo-de-teste-nao-real')
    await user.click(screen.getByRole('button', { name: 'Salvar configuração' }))

    await waitFor(() =>
      expect(integrationApi.saveConfig).toHaveBeenCalledWith({
        base_url: 'http://127.0.0.1:20128/v1',
        allow_remote: false,
        api_key: 'segredo-de-teste-nao-real',
        clear_api_key: false,
      }),
    )
    await waitFor(() => expect(keyField).toHaveValue(''))
    expect(screen.queryByText('segredo-de-teste-nao-real')).not.toBeInTheDocument()
  })

  it('testa a conexão e apresenta erro sanitizado', async () => {
    const user = userEvent.setup()
    vi.mocked(integrationApi.status).mockResolvedValue({
      ...STATUS,
      connected: false,
      model_count: null,
      error_code: 'ninerouter_unavailable',
      error_message: 'Falha simulada no status.',
    })
    vi.mocked(integrationApi.test).mockResolvedValue({
      ok: false,
      latency_ms: 9,
      model_count: null,
      error_code: 'ninerouter_unavailable',
      error_message: 'Serviço indisponível para teste.',
    })
    renderModels()

    await user.click(await screen.findByRole('button', { name: 'Testar conexão' }))

    expect((await screen.findAllByText('Serviço indisponível para teste.')).length).toBeGreaterThan(0)
    expect(integrationApi.test).toHaveBeenCalledOnce()
  })

  it('filtra por busca e por provedor sem inventar modelos', async () => {
    const user = userEvent.setup()
    renderModels()

    await screen.findByText('arsenal')
    const search = screen.getByLabelText('Buscar modelos')
    await user.type(search, 'gemini')

    expect(screen.queryByText('arsenal')).not.toBeInTheDocument()
    expect(screen.getByText('gemini/gemini-3.6-flash')).toBeInTheDocument()

    await user.clear(search)
    await user.selectOptions(screen.getByLabelText('Filtrar por provedor'), 'combo')

    expect(screen.getByText('arsenal')).toBeInTheDocument()
    expect(screen.queryByText('gemini/gemini-3.6-flash')).not.toBeInTheDocument()
  })

  it('exibe estado vazio quando o catálogo não tem modelos', async () => {
    vi.mocked(modelsApi.list).mockResolvedValue({
      models: [],
      total: 0,
      fetched_at: null,
      stale: false,
      error_message: null,
    })
    renderModels()

    expect(
      await screen.findByText(/O 9Router não retornou modelos/),
    ).toBeInTheDocument()
  })
})
