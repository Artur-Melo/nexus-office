import { useState, type FormEvent } from 'react'
import { Badge, Button, Card, EmptyState, PageHeader } from '../components/ui'
import { Icon } from '../components/icons'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Field, Select, TextArea, TextInput } from '../components/forms'
import { useToast } from '../components/ToastProvider'
import { ApiError, agentsApi, errorMessage, modelsApi } from '../lib/api'
import { mapFieldErrors } from '../lib/formErrors'
import { AGENT_STATUS, formatDateTime } from '../lib/format'
import { useApiQuery, useDebouncedValue } from '../hooks/useApiQuery'
import type { Agent, AgentInput, AgentStatus, ModelInfo } from '../types/api'

const EMPTY_FORM: AgentInput = {
  name: '',
  role: '',
  description: '',
  preferred_model: '',
  status: 'configuring',
}

function validate(values: AgentInput): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!values.name.trim()) {
    errors.name = 'Informe o nome do agente.'
  } else if (values.name.trim().length > 120) {
    errors.name = 'Use no máximo 120 caracteres.'
  }
  if (!values.role.trim()) {
    errors.role = 'Informe a função ou especialidade.'
  } else if (values.role.trim().length > 80) {
    errors.role = 'Use no máximo 80 caracteres.'
  }
  if (values.description.length > 2000) {
    errors.description = 'Use no máximo 2000 caracteres.'
  }
  if (values.preferred_model.length > 120) {
    errors.preferred_model = 'Use no máximo 120 caracteres.'
  }
  return errors
}

function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.charAt(0) ?? '?'
  const last = parts.length > 1 ? parts[parts.length - 1]?.charAt(0) ?? '' : ''
  return `${first}${last}`.toUpperCase()
}

interface AgentFormProps {
  initial: AgentInput
  submitLabel: string
  busy: boolean
  errors: Record<string, string>
  models: ModelInfo[]
  modelsError: string | null
  onSubmit: (values: AgentInput) => void
  onCancel: () => void
}

function AgentForm({
  initial,
  submitLabel,
  busy,
  errors,
  models,
  modelsError,
  onSubmit,
  onCancel,
}: AgentFormProps) {
  const [values, setValues] = useState<AgentInput>(initial)
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({})

  function update<K extends keyof AgentInput>(field: K, value: AgentInput[K]) {
    setValues((current) => ({ ...current, [field]: value }))
    setLocalErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const normalized: AgentInput = {
      name: values.name.trim(),
      role: values.role.trim(),
      description: values.description.trim(),
      preferred_model: values.preferred_model.trim(),
      status: values.status,
    }
    const nextErrors = validate(normalized)
    setLocalErrors(nextErrors)
    if (Object.keys(nextErrors).length === 0) {
      onSubmit(normalized)
    }
  }

  const shownErrors = { ...localErrors, ...errors }
  const currentModel = values.preferred_model
  const modelIsKnown = models.some((model) => model.id === currentModel)
  const modelHint = modelsError
    ? `Catálogo indisponível (${modelsError}). Você pode manter o valor atual ou deixar em branco.`
    : models.length === 0
      ? 'Catálogo vazio. Deixe em branco e escolha o modelo na execução.'
      : 'Opcional. O modelo escolhido na execução tem prioridade sobre esta preferência.'

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <div className="form__row">
        <Field label="Nome" htmlFor="agent-name" required error={shownErrors.name}>
          <TextInput
            id="agent-name"
            value={values.name}
            maxLength={120}
            autoFocus
            placeholder="Ex.: Helena"
            invalid={Boolean(shownErrors.name)}
            onChange={(event) => update('name', event.target.value)}
          />
        </Field>

        <Field label="Função ou especialidade" htmlFor="agent-role" required error={shownErrors.role}>
          <TextInput
            id="agent-role"
            value={values.role}
            maxLength={80}
            placeholder="Ex.: Pesquisadora"
            invalid={Boolean(shownErrors.role)}
            onChange={(event) => update('role', event.target.value)}
          />
        </Field>
      </div>

      <Field
        label="Descrição"
        htmlFor="agent-description"
        hint="O que este agente fará quando a execução existir."
        error={shownErrors.description}
      >
        <TextArea
          id="agent-description"
          value={values.description}
          maxLength={2000}
          rows={4}
          placeholder="Descreva a responsabilidade do agente."
          invalid={Boolean(shownErrors.description)}
          onChange={(event) => update('description', event.target.value)}
        />
      </Field>

      <div className="form__row">
        <Field
          label="Modelo preferencial"
          htmlFor="agent-model"
          hint={modelHint}
          error={shownErrors.preferred_model}
        >
          <Select
            id="agent-model"
            value={values.preferred_model}
            invalid={Boolean(shownErrors.preferred_model)}
            onChange={(event) => update('preferred_model', event.target.value)}
          >
            <option value="">Nenhum — escolher na execução</option>
            {currentModel && !modelIsKnown ? (
              <option value={currentModel}>{currentModel} (fora do catálogo)</option>
            ) : null}
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.id}
                {model.is_combo ? ' · combo' : model.owned_by ? ` · ${model.owned_by}` : ''}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="Status" htmlFor="agent-status" required error={shownErrors.status}>
          <Select
            id="agent-status"
            value={values.status}
            invalid={Boolean(shownErrors.status)}
            onChange={(event) => update('status', event.target.value as AgentStatus)}
          >
            {(Object.keys(AGENT_STATUS) as AgentStatus[]).map((status) => (
              <option key={status} value={status}>
                {AGENT_STATUS[status].label}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <div className="form__actions">
        <Button type="button" onClick={onCancel} disabled={busy}>
          Cancelar
        </Button>
        <Button type="submit" variant="primary" disabled={busy}>
          {busy ? 'Salvando...' : submitLabel}
        </Button>
      </div>
    </form>
  )
}

export function AgentsPage() {
  const { notify } = useToast()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'' | AgentStatus>('')
  const debouncedSearch = useDebouncedValue(search)

  const { data, loading, error, reload } = useApiQuery(
    () =>
      agentsApi.list({
        status: status || undefined,
        q: debouncedSearch.trim() || undefined,
      }),
    [status, debouncedSearch],
  )

  const modelsQuery = useApiQuery(() => modelsApi.list(), [])
  const modelOptions = modelsQuery.data?.models ?? []

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Agent | null>(null)
  const [saving, setSaving] = useState(false)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [details, setDetails] = useState<Agent | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Agent | null>(null)
  const [deleting, setDeleting] = useState(false)

  const agents = data ?? []
  const hasFilters = search.trim() !== '' || status !== ''

  function openCreate() {
    setEditing(null)
    setFormErrors({})
    setFormOpen(true)
  }

  function openEdit(agent: Agent) {
    setEditing(agent)
    setFormErrors({})
    setDetails(null)
    setFormOpen(true)
  }

  async function handleSubmit(values: AgentInput) {
    setSaving(true)
    setFormErrors({})
    try {
      if (editing) {
        await agentsApi.update(editing.id, values)
        notify('success', `Agente "${values.name}" atualizado.`)
      } else {
        await agentsApi.create(values)
        notify('success', `Agente "${values.name}" cadastrado.`)
      }
      setFormOpen(false)
      setEditing(null)
      reload()
    } catch (caught) {
      const fieldProblems = mapFieldErrors(caught)
      if (caught instanceof ApiError && caught.status === 409) {
        fieldProblems.name = caught.message
      }
      setFormErrors(fieldProblems)
      notify('error', errorMessage(caught))
    } finally {
      setSaving(false)
    }
  }

  async function confirmDelete() {
    if (!pendingDelete) return
    setDeleting(true)
    try {
      await agentsApi.remove(pendingDelete.id)
      notify('success', `Agente "${pendingDelete.name}" excluído.`)
      setPendingDelete(null)
      setDetails(null)
      reload()
    } catch (caught) {
      notify('error', errorMessage(caught))
    } finally {
      setDeleting(false)
    }
  }

  function clearFilters() {
    setSearch('')
    setStatus('')
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Nexus Agents"
        title="Quadro de agentes"
        description="Cadastro real de agentes como configurações persistidas. O modelo preferencial vem do catálogo do 9Router e pode ser trocado no momento da execução."
        badge={
          <Badge tone="muted">
            {loading && !data ? 'Carregando' : `${agents.length} ${agents.length === 1 ? 'agente' : 'agentes'}`}
          </Badge>
        }
        actions={
          <Button variant="primary" icon={<Icon name="plus" size={16} />} onClick={openCreate}>
            Novo agente
          </Button>
        }
      />

      <Card>
        <div className="toolbar">
          <div className="search-field">
            <Icon name="search" size={16} />
            <input
              className="input input--search"
              type="search"
              value={search}
              placeholder="Buscar por nome, função ou descrição"
              aria-label="Buscar agentes"
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="toolbar__filters">
            <Select
              aria-label="Filtrar por status"
              value={status}
              onChange={(event) => setStatus(event.target.value as '' | AgentStatus)}
            >
              <option value="">Todos os status</option>
              {(Object.keys(AGENT_STATUS) as AgentStatus[]).map((key) => (
                <option key={key} value={key}>
                  {AGENT_STATUS[key].label}
                </option>
              ))}
            </Select>

            {hasFilters ? (
              <Button type="button" onClick={clearFilters}>
                Limpar filtros
              </Button>
            ) : null}
          </div>
        </div>
      </Card>

      {error ? (
        <Card className="error-state">
          <span className="error-state__icon">
            <Icon name="shield" size={22} />
          </span>
          <div>
            <h2 className="error-state__title">Não foi possível carregar os agentes</h2>
            <p className="error-state__text">{error}</p>
          </div>
          <Button variant="primary" onClick={reload}>
            Tentar novamente
          </Button>
        </Card>
      ) : loading && !data ? (
        <div className="agent-grid" aria-hidden="true">
          {[0, 1, 2].map((card) => (
            <Card key={card} className="agent-card">
              <span className="skeleton skeleton--avatar" />
              <span className="skeleton skeleton--wide" />
              <span className="skeleton skeleton--short" />
              <span className="skeleton skeleton--medium" />
            </Card>
          ))}
          <p className="sr-only" role="status">
            Carregando agentes.
          </p>
        </div>
      ) : agents.length === 0 ? (
        hasFilters ? (
          <Card>
            <div className="filter-empty">
              <Icon name="search" size={22} />
              <p>Nenhum agente corresponde aos filtros atuais.</p>
              <Button onClick={clearFilters}>Limpar filtros</Button>
            </div>
          </Card>
        ) : (
          <EmptyState
            icon={<Icon name="agents" size={26} />}
            title="Nenhum agente cadastrado ainda."
            description="Um agente, nesta fase, é uma configuração: identidade, função, modelo preferencial e status. A execução real acontece na página Executions."
            points={[
              'Nome e função ou especialidade do agente.',
              'Descrição da responsabilidade planejada.',
              'Modelo preferencial escolhido no catálogo do 9Router.',
              'Status: ativo, pausado ou em configuração.',
              'Edição e exclusão com confirmação obrigatória.',
            ]}
            footer={
              <>
                <Button variant="primary" icon={<Icon name="plus" size={16} />} onClick={openCreate}>
                  Cadastrar primeiro agente
                </Button>
                <span className="empty-state__hint">
                  O cadastro não dispara nenhuma chamada ao 9Router.
                </span>
              </>
            }
          />
        )
      ) : (
        <div className="agent-grid">
          {agents.map((agent) => (
            <Card className="agent-card" key={agent.id}>
              <div className="agent-card__head">
                <span className="agent-avatar" aria-hidden="true">
                  {initials(agent.name)}
                </span>
                <div className="agent-card__identity">
                  <h2 className="agent-card__name">{agent.name}</h2>
                  <p className="agent-card__role">{agent.role}</p>
                </div>
                <Badge tone={AGENT_STATUS[agent.status].tone} dot>
                  {AGENT_STATUS[agent.status].label}
                </Badge>
              </div>

              <p className="agent-card__description">
                {agent.description || 'Nenhuma descrição informada.'}
              </p>

              <dl className="agent-card__meta">
                <div>
                  <dt>Modelo preferencial</dt>
                  <dd>{agent.preferred_model || 'Não definido'}</dd>
                </div>
                <div>
                  <dt>Atualizado em</dt>
                  <dd>{formatDateTime(agent.updated_at)}</dd>
                </div>
              </dl>

              <div className="agent-card__actions">
                <Button className="button--sm" onClick={() => setDetails(agent)}>
                  Detalhes
                </Button>
                <Button className="button--sm" onClick={() => openEdit(agent)}>
                  Editar
                </Button>
                <Button
                  className="button--sm button--danger-ghost"
                  onClick={() => setPendingDelete(agent)}
                >
                  Excluir
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {formOpen ? (
        <Modal
          open
          title={editing ? 'Editar agente' : 'Novo agente'}
          description="O cadastro é validado pelo backend antes de ser salvo. Nada é executado."
          onClose={() => {
            if (!saving) setFormOpen(false)
          }}
          size="wide"
        >
          <AgentForm
            key={editing?.id ?? 'new'}
            initial={
              editing
                ? {
                    name: editing.name,
                    role: editing.role,
                    description: editing.description,
                    preferred_model: editing.preferred_model,
                    status: editing.status,
                  }
                : EMPTY_FORM
            }
            submitLabel={editing ? 'Salvar alterações' : 'Cadastrar agente'}
            busy={saving}
            errors={formErrors}
            models={modelOptions}
            modelsError={modelsQuery.error}
            onSubmit={handleSubmit}
            onCancel={() => setFormOpen(false)}
          />
        </Modal>
      ) : null}

      {details ? (
        <Modal
          open
          title={details.name}
          description="Detalhes do agente"
          size="wide"
          onClose={() => setDetails(null)}
          footer={
            <>
              <Button
                className="button--danger-ghost"
                onClick={() => setPendingDelete(details)}
              >
                Excluir
              </Button>
              <Button variant="primary" onClick={() => openEdit(details)}>
                Editar agente
              </Button>
            </>
          }
        >
          <dl className="detail-grid">
            <div className="detail-grid__item">
              <dt>Função</dt>
              <dd>{details.role}</dd>
            </div>
            <div className="detail-grid__item">
              <dt>Status</dt>
              <dd>
                <Badge tone={AGENT_STATUS[details.status].tone} dot>
                  {AGENT_STATUS[details.status].label}
                </Badge>
              </dd>
            </div>
            <div className="detail-grid__item detail-grid__item--full">
              <dt>Descrição</dt>
              <dd>{details.description || 'Nenhuma descrição informada.'}</dd>
            </div>
            <div className="detail-grid__item detail-grid__item--full">
              <dt>Modelo preferencial</dt>
              <dd>
                <code>{details.preferred_model || 'Não definido'}</code>
              </dd>
            </div>
            <div className="detail-grid__item">
              <dt>Identificador</dt>
              <dd>
                <code>#{details.id}</code>
              </dd>
            </div>
            <div className="detail-grid__item">
              <dt>Criado em</dt>
              <dd>{formatDateTime(details.created_at)}</dd>
            </div>
            <div className="detail-grid__item">
              <dt>Atualizado em</dt>
              <dd>{formatDateTime(details.updated_at)}</dd>
            </div>
          </dl>
          <p className="modal__note">
            <Icon name="lock" size={14} />
            Este agente é uma configuração armazenada. A execução real acontece na página
            Executions, usando o modelo preferencial ou um modelo escolhido na tarefa.
          </p>
        </Modal>
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Excluir agente"
        message={
          <>
            Tem certeza de que deseja excluir <strong>{pendingDelete?.name}</strong>? O cadastro
            será removido do banco local.
          </>
        }
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
