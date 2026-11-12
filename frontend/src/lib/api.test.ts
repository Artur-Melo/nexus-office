import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ApiError,
  agentsApi,
  errorMessage,
  executionsApi,
  integrationApi,
  modelsApi,
  projectsApi,
  systemApi,
} from './api'

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('cliente HTTP da API', () => {
  it('envia criação com JSON e devolve o recurso criado', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(jsonResponse({ id: 1, name: 'Portal', status: 'planning' }, 201))
    vi.stubGlobal('fetch', fetchMock)

    const created = await projectsApi.create({
      name: 'Portal',
      description: '',
      status: 'planning',
    })

    expect(created).toMatchObject({ id: 1, name: 'Portal' })
    expect(fetchMock).toHaveBeenCalledOnce()

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/api/projects')
    expect(init.method).toBe('POST')
    expect((init.headers as Headers).get('Content-Type')).toBe('application/json')
  })

  it('monta filtros de busca e status na query string', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await agentsApi.list({ status: 'active', q: 'pesquisa' })

    const [url] = fetchMock.mock.calls[0] as [string]
    expect(url).toContain('status=active')
    expect(url).toContain('q=pesquisa')
  })

  it('traduz erro do backend em ApiError com código e detalhes', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        jsonResponse(
          {
            error: {
              code: 'validation_error',
              message: 'Dados inválidos.',
              details: [{ field: 'name', message: 'Informe o nome.' }],
            },
          },
          422,
        ),
      ),
    )

    const error = await projectsApi
      .create({ name: '', description: '', status: 'planning' })
      .catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 422,
      code: 'validation_error',
      message: 'Dados inválidos.',
      details: [{ field: 'name', message: 'Informe o nome.' }],
    })
    expect(errorMessage(error)).toBe('Dados inválidos.')
  })

  it('trata resposta 204 sem corpo', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 204 })))

    await expect(projectsApi.remove(7)).resolves.toBeUndefined()
  })

  it('converte falha de conexão em erro de rede legível', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error = await projectsApi.list().catch((caught: unknown) => caught)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 0, code: 'network_error' })
    expect(errorMessage(error)).toContain('Não foi possível conectar à API local')
  })

  it('consulta o health real do backend', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(jsonResponse({ status: 'ok', dependencies: { database: 'ok' } })),
    )

    const health = await systemApi.health()

    expect(health.status).toBe('ok')
    expect(health.dependencies?.database).toBe('ok')
  })

  it('consulta o status da integração em rota própria', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        base_url: 'http://127.0.0.1:20128/v1',
        key_configured: true,
        key_source: 'credential_manager',
        connected: true,
        model_count: 424,
      }),
    )
    vi.stubGlobal('fetch', fetchMock)

    const status = await integrationApi.status()

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/api/integrations/9router/status')
    expect(init.method ?? 'GET').toBe('GET')
    expect(status.key_configured).toBe(true)
    expect(JSON.stringify(status)).not.toContain('api_key')
  })

  it('força atualização do catálogo com POST', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ models: [], total: 0, fetched_at: null, stale: false, error_message: null }),
    )
    vi.stubGlobal('fetch', fetchMock)

    await modelsApi.refresh()

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/api/models/refresh')
    expect(init.method).toBe('POST')
  })

  it('envia execução com agente, projeto, prompt e modelo', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ id: 12, status: 'succeeded', model_requested: 'arsenal' }, 201),
    )
    vi.stubGlobal('fetch', fetchMock)

    const execution = await executionsApi.create({
      agent_id: 3,
      project_id: 7,
      prompt: 'Responda OK.',
      model: 'arsenal',
    })

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect(url).toContain('/api/executions')
    expect(init.method).toBe('POST')
    expect(JSON.parse(String(init.body))).toEqual({
      agent_id: 3,
      project_id: 7,
      prompt: 'Responda OK.',
      model: 'arsenal',
    })
    expect(execution).toMatchObject({ id: 12, status: 'succeeded' })
  })

  it('monta filtros numéricos do histórico de execuções', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse([]))
    vi.stubGlobal('fetch', fetchMock)

    await executionsApi.list({ agent_id: 3, status: 'failed', limit: 20 })

    const [url] = fetchMock.mock.calls[0] as [string]
    expect(url).toContain('agent_id=3')
    expect(url).toContain('status=failed')
    expect(url).toContain('limit=20')
  })
})
