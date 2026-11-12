import { useState, type FormEvent } from 'react'
import { Badge, Button, Card, CardHeader, PageHeader } from '../components/ui'
import { Icon } from '../components/icons'
import { Modal } from '../components/Modal'
import { Field, Select, TextArea } from '../components/forms'
import { useToast } from '../components/ToastProvider'
import {
  agentsApi,
  errorMessage,
  executionsApi,
  modelsApi,
  projectsApi,
} from '../lib/api'
import {
  EXECUTION_STATUS,
  formatDateTime,
  formatLatency,
  formatTokens,
} from '../lib/format'
import { useApiQuery } from '../hooks/useApiQuery'
import type { Execution } from '../types/api'

const EMPTY_FORM = {
  agentId: '',
  projectId: '',
  model: '',
  prompt: '',
}

interface ExecutionFormState {
  agentId: string
  projectId: string
  model: string
  prompt: string
}

interface ExecutionsPageProps {
  onNavigate?: (path: string) => void
}

function ExecutionMeta({ execution }: { execution: Execution }) {
  return (
    <dl className="detail-grid execution-meta">
      <div className="detail-grid__item">
        <dt>Agente</dt>
        <dd>{execution.agent_name}</dd>
      </div>
      <div className="detail-grid__item">
        <dt>Projeto</dt>
        <dd>{execution.project_name ?? 'Sem projeto'}</dd>
      </div>
      <div className="detail-grid__item">
        <dt>Modelo solicitado</dt>
        <dd>
          <code>{execution.model_requested}</code>
        </dd>
      </div>
      <div className="detail-grid__item">
        <dt>Modelo resolvido</dt>
        <dd>
          <code>{execution.model_resolved ?? 'Não informado pelo 9Router'}</code>
        </dd>
      </div>
      <div className="detail-grid__item">
        <dt>Tokens</dt>
        <dd>
          {formatTokens(execution.prompt_tokens)} entrada ·{' '}
          {formatTokens(execution.completion_tokens)} saída ·{' '}
          {formatTokens(execution.total_tokens)} total
        </dd>
      </div>
      <div className="detail-grid__item">
        <dt>Latência</dt>
        <dd>{formatLatency(execution.latency_ms)}</dd>
      </div>
      <div className="detail-grid__item">
        <dt>Início</dt>
        <dd>{formatDateTime(execution.started_at)}</dd>
      </div>
      <div className="detail-grid__item">
        <dt>Conclusão</dt>
        <dd>{execution.finished_at ? formatDateTime(execution.finished_at) : '—'}</dd>
      </div>
    </dl>
  )
}

export function ExecutionsPage({ onNavigate }: ExecutionsPageProps) {
  const { notify } = useToast()

  const agents = useApiQuery(() => agentsApi.list(), [])
  const projects = useApiQuery(() => projectsApi.list(), [])
  const models = useApiQuery(() => modelsApi.list(), [])
  const history = useApiQuery(() => executionsApi.list({ limit: 50 }), [])

  const [form, setForm] = useState<ExecutionFormState>(EMPTY_FORM)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)
  const [runError, setRunError] = useState<string | null>(null)
  const [result, setResult] = useState<Execution | null>(null)
  const [detail, setDetail] = useState<Execution | null>(null)

  const agentList = agents.data ?? []
  const projectList = projects.data ?? []
  const modelList = models.data?.models ?? []
  const executions = history.data ?? []

  const selectedAgent = agentList.find((agent) => String(agent.id) === form.agentId)
  const preferredModel = selectedAgent?.preferred_model?.trim() ?? ''
  const hasModel = form.model !== '' || preferredModel !== ''

  function update(field: keyof ExecutionFormState, value: string) {
    setForm((current) => ({ ...current, [field]: value }))
    setFormErrors((current) => {
      if (!current[field]) return current
      const next = { ...current }
      delete next[field]
      return next
    })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const errors: Record<string, string> = {}
    if (!form.agentId) {
      errors.agentId = 'Selecione o agente que vai executar a tarefa.'
    }
    if (!form.prompt.trim()) {
      errors.prompt = 'Escreva a tarefa que deve ser enviada ao modelo.'
    }
    if (form.agentId && !hasModel) {
      errors.model =
        'Este agente não tem modelo preferencial. Selecione um modelo para esta execução.'
    }
    setFormErrors(errors)
    if (Object.keys(errors).length > 0) return

    setSubmitting(true)
    setRunError(null)
    try {
      const execution = await executionsApi.create({
        agent_id: Number(form.agentId),
        project_id: form.projectId ? Number(form.projectId) : undefined,
        prompt: form.prompt.trim(),
        model: form.model || undefined,
      })
      setResult(execution)
      history.reload()
      if (execution.status === 'succeeded') {
        notify('success', `Execução #${execution.id} concluída.`)
      } else if (execution.status === 'timeout') {
        notify('error', `Execução #${execution.id} excedeu o tempo limite.`)
      } else {
        notify('error', `Execução #${execution.id} falhou.`)
      }
    } catch (caught) {
      setRunError(errorMessage(caught))
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="page">
      <PageHeader
        eyebrow="Nexus Executions"
        title="Execução de tarefas"
        description="Envie uma tarefa a um agente e acompanhe a resposta real do 9Router, com modelo solicitado, modelo resolvido e uso de tokens."
        badge={
          <Badge tone="violet">
            {history.loading && !history.data ? 'Carregando' : `${executions.length} no histórico`}
          </Badge>
        }
        actions={
          <Button onClick={history.reload} icon={<Icon name="activity" size={15} />}>
            Atualizar histórico
          </Button>
        }
      />

      <div className="notice" role="status">
        <span className="notice__icon">
          <Icon name="shield" size={16} />
        </span>
        <p>
          <strong>A chamada acontece apenas no backend.</strong> O Nexus envia uma entrada e
          registra uma resposta. O fallback entre modelos continua sendo responsabilidade exclusiva
          do 9Router, e a chave nunca chega ao navegador.
        </p>
      </div>

      <div className="hq-grid">
        <Card elevated>
          <CardHeader
            title="Nova execução"
            description="A execução é síncrona. O botão fica bloqueado enquanto o 9Router responde."
          />

          {agents.error ? (
            <div className="inline-empty">
              <Icon name="agents" size={22} />
              <p>Não foi possível carregar os agentes.</p>
              <span className="inline-empty__hint">{agents.error}</span>
              <Button onClick={agents.reload}>Tentar novamente</Button>
            </div>
          ) : agents.loading && !agents.data ? (
            <div className="skeleton-list" aria-hidden="true">
              <span className="skeleton skeleton--wide" />
              <span className="skeleton skeleton--medium" />
              <span className="skeleton skeleton--wide" />
            </div>
          ) : agentList.length === 0 ? (
            <div className="inline-empty">
              <Icon name="agents" size={22} />
              <p>Nenhum agente cadastrado.</p>
              <span className="inline-empty__hint">
                Um agente guarda a identidade e o modelo preferencial usados na execução.
              </span>
              {onNavigate ? (
                <Button variant="primary" onClick={() => onNavigate('/agents')}>
                  Cadastrar agente
                </Button>
              ) : null}
            </div>
          ) : (
            <form className="form" onSubmit={handleSubmit} noValidate>
              <div className="form__row">
                <Field
                  label="Agente"
                  htmlFor="execution-agent"
                  required
                  error={formErrors.agentId}
                >
                  <Select
                    id="execution-agent"
                    value={form.agentId}
                    invalid={Boolean(formErrors.agentId)}
                    disabled={submitting}
                    onChange={(event) => update('agentId', event.target.value)}
                  >
                    <option value="">Selecione um agente</option>
                    {agentList.map((agent) => (
                      <option key={agent.id} value={agent.id}>
                        {agent.name} · {agent.role}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Projeto" htmlFor="execution-project" hint="Opcional.">
                  <Select
                    id="execution-project"
                    value={form.projectId}
                    disabled={submitting}
                    onChange={(event) => update('projectId', event.target.value)}
                  >
                    <option value="">Sem projeto</option>
                    {projectList.map((project) => (
                      <option key={project.id} value={project.id}>
                        {project.name}
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>

              <Field
                label="Modelo"
                htmlFor="execution-model"
                error={formErrors.model}
                hint={
                  selectedAgent
                    ? preferredModel
                      ? `Deixe em branco para usar o preferencial do agente: ${preferredModel}`
                      : 'O agente não tem modelo preferencial. Escolha um modelo para esta execução.'
                    : 'Opcional. Sem escolha, o Nexus usa o modelo preferencial do agente.'
                }
              >
                <Select
                  id="execution-model"
                  value={form.model}
                  invalid={Boolean(formErrors.model)}
                  disabled={submitting}
                  onChange={(event) => update('model', event.target.value)}
                >
                  <option value="">
                    {preferredModel ? `Usar preferencial (${preferredModel})` : 'Não definir aqui'}
                  </option>
                  {modelList.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.is_combo
                        ? `${model.id} · combo`
                        : `${model.id}${model.owned_by ? ` · ${model.owned_by}` : ''}`}
                    </option>
                  ))}
                </Select>
              </Field>

              {models.error ? (
                <p className="field__hint">
                  Catálogo indisponível: {models.error}
                </p>
              ) : null}

              <Field
                label="Tarefa"
                htmlFor="execution-prompt"
                required
                hint="Uma entrada e uma resposta. Não há conversa persistente nesta fase."
                error={formErrors.prompt}
              >
                <TextArea
                  id="execution-prompt"
                  value={form.prompt}
                  rows={7}
                  maxLength={8000}
                  placeholder="Descreva com clareza o que o agente deve fazer."
                  invalid={Boolean(formErrors.prompt)}
                  disabled={submitting}
                  onChange={(event) => update('prompt', event.target.value)}
                />
              </Field>

              {runError ? (
                <p className="form-error" role="alert">
                  {runError}
                </p>
              ) : null}

              <div className="form__actions">
                <Button type="submit" variant="primary" disabled={submitting}>
                  {submitting ? 'Executando...' : 'Executar tarefa'}
                </Button>
              </div>
            </form>
          )}
        </Card>

        <Card>
          <CardHeader
            title="Resultado"
            description="Somente a execução mais recente desta sessão"
            action={
              result ? (
                <Badge tone={EXECUTION_STATUS[result.status].tone} dot>
                  {EXECUTION_STATUS[result.status].label}
                </Badge>
              ) : undefined
            }
          />

          {!result ? (
            <div className="inline-empty">
              <Icon name="terminal" size={22} />
              <p>Nenhuma execução nesta sessão.</p>
              <span className="inline-empty__hint">
                Preencha a tarefa e clique em Executar. A resposta do 9Router aparecerá aqui.
              </span>
            </div>
          ) : (
            <div className="execution-result">
              {result.status === 'succeeded' ? (
                <div className="execution-response" aria-live="polite">
                  {result.response_text}
                </div>
              ) : (
                <div className="execution-failure" role="alert">
                  <strong>
                    {result.status === 'timeout'
                      ? 'O tempo limite foi excedido.'
                      : 'A execução falhou.'}
                  </strong>
                  <p>{result.error_message ?? 'O 9Router não informou detalhes.'}</p>
                  {result.error_code ? <code>{result.error_code}</code> : null}
                </div>
              )}

              <ExecutionMeta execution={result} />
            </div>
          )}
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Histórico de execuções"
          description="Registro persistido no banco local, com modelos e uso reais"
          action={
            <Badge tone="muted">
              {history.loading && !history.data ? 'Carregando' : `${executions.length} registros`}
            </Badge>
          }
        />

        {history.error ? (
          <div className="inline-empty">
            <Icon name="shield" size={22} />
            <p>Não foi possível carregar o histórico.</p>
            <span className="inline-empty__hint">{history.error}</span>
            <Button onClick={history.reload}>Tentar novamente</Button>
          </div>
        ) : history.loading && !history.data ? (
          <div className="skeleton-list" aria-hidden="true">
            <span className="skeleton skeleton--wide" />
            <span className="skeleton skeleton--medium" />
            <span className="skeleton skeleton--wide" />
          </div>
        ) : executions.length === 0 ? (
          <div className="table-empty">
            <Icon name="activity" size={20} />
            <span>Nenhuma execução registrada. O histórico começa na primeira tarefa enviada.</span>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Execução</th>
                  <th scope="col">Agente</th>
                  <th scope="col">Status</th>
                  <th scope="col">Modelo resolvido</th>
                  <th scope="col">Tokens</th>
                  <th scope="col">Latência</th>
                  <th scope="col">Quando</th>
                  <th scope="col">Ações</th>
                </tr>
              </thead>
              <tbody>
                {executions.map((execution) => (
                  <tr key={execution.id}>
                    <td>
                      <code>#{execution.id}</code>
                    </td>
                    <td>{execution.agent_name}</td>
                    <td>
                      <Badge tone={EXECUTION_STATUS[execution.status].tone} dot>
                        {EXECUTION_STATUS[execution.status].label}
                      </Badge>
                    </td>
                    <td>
                      <code>{execution.model_resolved ?? execution.model_requested}</code>
                    </td>
                    <td>{formatTokens(execution.total_tokens)}</td>
                    <td>{formatLatency(execution.latency_ms)}</td>
                    <td>{formatDateTime(execution.created_at)}</td>
                    <td>
                      <Button
                        className="button--sm"
                        onClick={() => setDetail(execution)}
                      >
                        Detalhes
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {detail ? (
        <Modal
          open
          title={`Execução #${detail.id}`}
          description={`${detail.agent_name} · ${EXECUTION_STATUS[detail.status].label}`}
          size="wide"
          onClose={() => setDetail(null)}
        >
          <ExecutionMeta execution={detail} />
          <div className="execution-detail-block">
            <h3 className="execution-detail-title">Tarefa enviada</h3>
            <p className="execution-prompt">{detail.prompt}</p>
          </div>
          <div className="execution-detail-block">
            <h3 className="execution-detail-title">Resposta</h3>
            {detail.response_text ? (
              <p className="execution-response">{detail.response_text}</p>
            ) : (
              <p className="execution-prompt">
                {detail.error_message ?? 'Nenhuma resposta foi registrada.'}
              </p>
            )}
          </div>
        </Modal>
      ) : null}
    </div>
  )
}
