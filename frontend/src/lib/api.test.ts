import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiError, agentsApi, errorMessage, projectsApi, systemApi } from './api'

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
})
