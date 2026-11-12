import { useEffect, useState, type FormEvent } from 'react'
import { Badge, Button, Card, CardHeader, PageHeader } from '../components/ui'
import { Icon } from '../components/icons'
import { Field, Select, TextInput } from '../components/forms'
import { useToast } from '../components/ToastProvider'
import { errorMessage, integrationApi, modelsApi } from '../lib/api'
import { formatContext, formatDateTime, formatLatency } from '../lib/format'
import { useApiQuery } from '../hooks/useApiQuery'
import type { IntegrationTestResult, KeySource, ModelInfo } from '../types/api'

const KEY_SOURCE_LABEL: Record<KeySource, string> = {
  credential_manager: 'Windows Credential Manager',
  environment: 'Variável de ambiente',
  none: 'Nenhuma',
}

const VISIBLE_LIMIT = 200

/** Lista legível das capacidades informadas pelo 9Router. */
function capabilityLabels(model: ModelInfo): string[] {
  const labels: string[] = []
  const capabilities = model.capabilities ?? {}
  for (const [key, value] of Object.entries(capabilities)) {
    if (key === 'contextWindow') continue
    if (value === true) {
      labels.push(key)
    } else if (typeof value === 'string' && value.trim()) {
      labels.push(`${key}: ${value}`)
    } else if (typeof value === 'number') {
      labels.push(`${key}: ${value}`)
    }
  }
  return labels
}

function isArsenal(model: ModelInfo): boolean {
  return model.id.toLowerCase() === 'arsenal'
}

export function ModelsPage() {
  const { notify } = useToast()

  const statusQuery = useApiQuery(() => integrationApi.status(), [])
  const catalogQuery = useApiQuery(() => modelsApi.list(), [])

  const [baseUrl, setBaseUrl] = useState('http://127.0.0.1:20128/v1')
  const [allowRemote, setAllowRemote] = useState(false)
  const [apiKey, setApiKey] = useState('')
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [refreshing, setRefreshing] = useState(false)
  const [configError, setConfigError] = useState<string | null>(null)
  const [testResult, setTestResult] = useState<IntegrationTestResult | null>(null)
  const [search, setSearch] = useState('')
  const [provider, setProvider] = useState('')

  const status = statusQuery.data

  useEffect(() => {
    if (!statusQuery.data) return
    setBaseUrl(statusQuery.data.base_url)
    setAllowRemote(statusQuery.data.allow_remote)
  }, [statusQuery.data])

  const allModels = catalogQuery.data?.models ?? []
  const providers = Array.from(
    new Set(allModels.map((model) => model.owned_by).filter(Boolean)),
  ).sort((a, b) => a.localeCompare(b))

  const term = search.trim().toLowerCase()
  const filtered = allModels.filter((model) => {
    if (provider && model.owned_by !== provider) return false
    if (!term) return true
    return (
      model.id.toLowerCase().includes(term) || model.owned_by.toLowerCase().includes(term)
    )
  })
  const visible = filtered.slice(0, VISIBLE_LIMIT)

  const statusBadge = statusQuery.loading && !status ? (
    <Badge tone="muted">Verificando conexão</Badge>
  ) : status?.connected ? (
    <Badge tone="success" dot>
      9Router conectado
    </Badge>
  ) : (
    <Badge tone="warning" dot>
      Sem conexão verificada
    </Badge>
  )

  async function saveConfig(clearKey = false) {
    if (saving) return
    setSaving(true)
    setConfigError(null)
    try {
      await integrationApi.saveConfig({
        base_url: baseUrl.trim(),
        allow_remote: allowRemote,
        api_key: !clearKey && apiKey.trim() ? apiKey.trim() : undefined,
        clear_api_key: clearKey,
      })
      setApiKey('')
      setTestResult(null)
      notify(
        'success',
        clearKey ? 'Chave removida do armazenamento seguro.' : 'Configuração do 9Router salva.',
      )
      statusQuery.reload()
      catalogQuery.reload()
    } catch (caught) {
      setConfigError(errorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void saveConfig()
  }

  async function testConnection() {
    if (testing) return
    setTesting(true)
    setTestResult(null)
    try {
      const result = await integrationApi.test()
      setTestResult(result)
      if (result.ok) {
        notify('success', 'Conexão com o 9Router validada.')
      } else {
        notify('error', result.error_message ?? 'A conexão falhou.')
      }
    } catch (caught) {
      notify('error', errorMessage(caught))
    } finally {
      setTesting(false)
    }
  }

  async function refreshCatalog() {
    if (refreshing) return
    setRefreshing(true)
    try {
      await modelsApi.refresh()
      notify('success', 'Catálogo atualizado a partir do 9Router.')
      catalogQuery.reload()
    } catch (caught) {
      notify('error', errorMessage(caught))
    } finally {
      setRefreshing(false)
    }
  }

  function clearFilters() {
    setSearch('')
    setProvider('')
  }

  const hasFilters = term !== '' || provider !== ''

  return (
    <div className="page">
      <PageHeader
        eyebrow="Nexus Models"
        title="Conexão e catálogo do 9Router"
        description="O 9Router é a única fonte de modelos nesta fase. O banco local guarda apenas um cache de 5 minutos, atualizado manualmente quando necessário."
        badge={statusBadge}
        actions={
          <Button onClick={refreshCatalog} disabled={refreshing} icon={<Icon name="models" size={15} />}>
            {refreshing ? 'Atualizando...' : 'Atualizar catálogo'}
          </Button>
        }
      />

      <div className="notice" role="status">
        <span className="notice__icon">
          <Icon name="lock" size={16} />
        </span>
        <p>
          <strong>A chave nunca é devolvida ao navegador.</strong> Ela é gravada no Windows
          Credential Manager (ou lida de <code>NINEROUTER_API_KEY</code> no backend) e usada
          somente nas chamadas do servidor ao 9Router.
        </p>
      </div>

      {statusQuery.error ? (
        <Card className="error-state">
          <span className="error-state__icon">
            <Icon name="shield" size={22} />
          </span>
          <div>
            <h2 className="error-state__title">Não foi possível consultar a integração</h2>
            <p className="error-state__text">{statusQuery.error}</p>
          </div>
          <Button variant="primary" onClick={statusQuery.reload}>
            Tentar novamente
          </Button>
        </Card>
      ) : (
        <Card elevated>
          <CardHeader
            title="Conexão com o 9Router"
            description="Endereço, credencial e armazenamento usados pelo backend"
            action={status ? <Badge tone={status.allow_remote ? 'warning' : 'info'}>
              {status.allow_remote ? 'Acesso remoto permitido' : 'Somente loopback'}
            </Badge> : undefined}
          />

          {statusQuery.loading && !status ? (
            <div className="skeleton-list" aria-hidden="true">
              <span className="skeleton skeleton--wide" />
              <span className="skeleton skeleton--medium" />
              <span className="skeleton skeleton--wide" />
            </div>
          ) : status ? (
            <>
              <dl className="detail-grid">
                <div className="detail-grid__item">
                  <dt>Endpoint</dt>
                  <dd>
                    <code>{status.base_url}</code>
                  </dd>
                </div>
                <div className="detail-grid__item">
                  <dt>Credencial</dt>
                  <dd>
                    <Badge tone={status.key_configured ? 'success' : 'warning'} dot>
                      {status.key_configured ? 'Configurada' : 'Ausente'}
                    </Badge>{' '}
                    {KEY_SOURCE_LABEL[status.key_source]}
                  </dd>
                </div>
                <div className="detail-grid__item">
                  <dt>Armazenamento</dt>
                  <dd>{status.storage_backend}</dd>
                </div>
                <div className="detail-grid__item">
                  <dt>Catálogo remoto</dt>
                  <dd>
                    {status.model_count === null
                      ? 'Não verificado'
                      : `${status.model_count} modelos`}
                  </dd>
                </div>
                <div className="detail-grid__item">
                  <dt>Latência da verificação</dt>
                  <dd>{formatLatency(status.latency_ms)}</dd>
                </div>
                <div className="detail-grid__item">
                  <dt>Última leitura do cache</dt>
                  <dd>
                    {catalogQuery.data?.fetched_at
                      ? formatDateTime(catalogQuery.data.fetched_at)
                      : 'Sem cache'}
                  </dd>
                </div>
              </dl>

              {status.error_message ? (
                <p className="integration-error" role="alert">
                  {status.error_message}
                </p>
              ) : (
                <p className="form-success" role="status">
                  Conexão autenticada com o 9Router. A chave permanece apenas no backend.
                </p>
              )}

              <form className="form integration-form" onSubmit={handleSubmit} noValidate>
                <div className="form__row">
                  <Field
                    label="Base URL"
                    htmlFor="integration-base-url"
                    required
                    hint="Use http://127.0.0.1:20128/v1 por padrão. Acesso remoto exige autorização explícita."
                  >
                    <TextInput
                      id="integration-base-url"
                      value={baseUrl}
                      maxLength={300}
                      placeholder="http://127.0.0.1:20128/v1"
                      disabled={saving}
                      onChange={(event) => setBaseUrl(event.target.value)}
                    />
                  </Field>

                  <Field
                    label="Nova API Key"
                    htmlFor="integration-api-key"
                    hint="Opcional. Deixe em branco para manter a chave atual."
                  >
                    <TextInput
                      id="integration-api-key"
                      type="password"
                      value={apiKey}
                      maxLength={500}
                      autoComplete="new-password"
                      placeholder="Somente no momento da gravação"
                      disabled={saving}
                      onChange={(event) => setApiKey(event.target.value)}
                    />
                  </Field>
                </div>

                <label className="checkbox-row" htmlFor="integration-allow-remote">
                  <input
                    id="integration-allow-remote"
                    type="checkbox"
                    checked={allowRemote}
                    disabled={saving}
                    onChange={(event) => setAllowRemote(event.target.checked)}
                  />
                  <span>
                    Permitir acesso remoto ao 9Router
                    <span className="checkbox-row__hint">
                      Sem esta opção, apenas 127.0.0.1, localhost e ::1 são aceitos.
                    </span>
                  </span>
                </label>

                <p className="field__hint">
                  O teste de conexão usa a configuração já salva. Salve antes de testar se alterou
                  o endereço ou a chave.
                </p>

                {configError ? (
                  <p className="form-error" role="alert">
                    {configError}
                  </p>
                ) : null}

                {testResult ? (
                  <p
                    className={testResult.ok ? 'form-success' : 'form-error'}
                    role="status"
                  >
                    {testResult.ok
                      ? `Conexão validada em ${formatLatency(testResult.latency_ms)}. ${testResult.model_count ?? 0} modelos disponíveis.`
                      : testResult.error_message ?? 'A conexão falhou.'}
                  </p>
                ) : null}

                <div className="form__actions">
                  {status.key_configured ? (
                    <Button
                      type="button"
                      className="button--danger-ghost"
                      disabled={saving}
                      onClick={() => void saveConfig(true)}
                    >
                      Remover chave
                    </Button>
                  ) : null}
                  <Button type="button" onClick={testConnection} disabled={testing || saving}>
                    {testing ? 'Testando...' : 'Testar conexão'}
                  </Button>
                  <Button type="submit" variant="primary" disabled={saving}>
                    {saving ? 'Salvando...' : 'Salvar configuração'}
                  </Button>
                </div>
              </form>
            </>
          ) : null}
        </Card>
      )}

      <Card>
        <CardHeader
          title="Catálogo de modelos"
          description="Fonte da verdade: GET /v1/models do 9Router. O banco local é apenas cache."
          action={
            <Badge tone="muted">
              {catalogQuery.loading && !catalogQuery.data
                ? 'Carregando'
                : `${catalogQuery.data?.total ?? 0} modelos`}
            </Badge>
          }
        />

        {catalogQuery.data?.stale ? (
          <div className="notice notice--warning" role="alert">
            <span className="notice__icon">
              <Icon name="clock" size={16} />
            </span>
            <p>
              <strong>Catálogo em cache.</strong>{' '}
              {catalogQuery.data.error_message ?? 'O 9Router não respondeu à atualização.'}
            </p>
          </div>
        ) : null}

        <div className="toolbar catalog-toolbar">
          <div className="search-field">
            <Icon name="search" size={16} />
            <input
              className="input input--search"
              type="search"
              value={search}
              placeholder="Buscar por modelo ou provedor"
              aria-label="Buscar modelos"
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="toolbar__filters">
            <Select
              aria-label="Filtrar por provedor"
              value={provider}
              onChange={(event) => setProvider(event.target.value)}
            >
              <option value="">Todos os provedores</option>
              {providers.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </Select>
            {hasFilters ? <Button onClick={clearFilters}>Limpar filtros</Button> : null}
          </div>
        </div>

        {catalogQuery.error ? (
          <div className="inline-empty">
            <Icon name="cloud" size={22} />
            <p>Não foi possível carregar o catálogo.</p>
            <span className="inline-empty__hint">{catalogQuery.error}</span>
            <Button onClick={catalogQuery.reload}>Tentar novamente</Button>
          </div>
        ) : catalogQuery.loading && !catalogQuery.data ? (
          <div className="skeleton-list" aria-hidden="true">
            <span className="skeleton skeleton--wide" />
            <span className="skeleton skeleton--medium" />
            <span className="skeleton skeleton--wide" />
          </div>
        ) : allModels.length === 0 ? (
          <div className="table-empty">
            <Icon name="models" size={20} />
            <span>O 9Router não retornou modelos. Verifique a conexão e a credencial.</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="filter-empty">
            <Icon name="search" size={22} />
            <p>Nenhum modelo corresponde aos filtros atuais.</p>
            <Button onClick={clearFilters}>Limpar filtros</Button>
          </div>
        ) : (
          <>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th scope="col">Modelo</th>
                    <th scope="col">Provedor</th>
                    <th scope="col">Tipo</th>
                    <th scope="col">Contexto</th>
                    <th scope="col">Capacidades</th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((model) => {
                    const labels = capabilityLabels(model)
                    return (
                      <tr
                        key={model.id}
                        className={isArsenal(model) ? 'model-row model-row--highlight' : 'model-row'}
                      >
                        <td>
                          <span className="model-id">
                            <code>{model.id}</code>
                            {isArsenal(model) ? <Badge tone="violet">Arsenal</Badge> : null}
                          </span>
                        </td>
                        <td>{model.owned_by || '—'}</td>
                        <td>
                          {model.is_combo ? (
                            <Badge tone="violet">Combo</Badge>
                          ) : (
                            <Badge tone="muted">Modelo</Badge>
                          )}
                        </td>
                        <td>{formatContext(model.context_length)}</td>
                        <td>
                          {labels.length > 0 ? (
                            <span className="capability-chips">
                              {labels.map((label) => (
                                <span className="chip" key={label}>
                                  {label}
                                </span>
                              ))}
                            </span>
                          ) : (
                            <span className="cell-muted">Não informadas</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <p className="catalog-footnote">
              {filtered.length > VISIBLE_LIMIT
                ? `Mostrando ${VISIBLE_LIMIT} de ${filtered.length} modelos filtrados. Use a busca para refinar.`
                : `${filtered.length} de ${allModels.length} modelos exibidos.`}
            </p>
          </>
        )}
      </Card>
    </div>
  )
}
