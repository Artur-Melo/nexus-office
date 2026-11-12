import { useState, type FormEvent } from 'react'
import { Badge, Button, Card, CardHeader, EmptyState, PageHeader } from '../components/ui'
import { Icon } from '../components/icons'
import { Modal } from '../components/Modal'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { Field, Select, TextArea, TextInput } from '../components/forms'
import { useToast } from '../components/ToastProvider'
import { ApiError, errorMessage, projectsApi } from '../lib/api'
import { mapFieldErrors } from '../lib/formErrors'
import { PROJECT_STATUS, formatDateTime } from '../lib/format'
import { useApiQuery, useDebouncedValue } from '../hooks/useApiQuery'
import type { Project, ProjectInput, ProjectStatus } from '../types/api'

const EMPTY_FORM: ProjectInput = { name: '', description: '', status: 'planning' }

function validate(values: ProjectInput): Record<string, string> {
  const errors: Record<string, string> = {}
  if (!values.name.trim()) {
    errors.name = 'Informe o nome do projeto.'
  } else if (values.name.trim().length > 120) {
    errors.name = 'Use no máximo 120 caracteres.'
  }
  if (values.description.length > 2000) {
    errors.description = 'Use no máximo 2000 caracteres.'
  }
  return errors
}

interface ProjectFormProps {
  initial: ProjectInput
  submitLabel: string
  busy: boolean
  errors: Record<string, string>
  onSubmit: (values: ProjectInput) => void
  onCancel: () => void
}

function ProjectForm({ initial, submitLabel, busy, errors, onSubmit, onCancel }: ProjectFormProps) {
  const [values, setValues] = useState<ProjectInput>(initial)
  const [localErrors, setLocalErrors] = useState<Record<string, string>>({})

  function update<K extends keyof ProjectInput>(field: K, value: ProjectInput[K]) {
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
    const normalized: ProjectInput = {
      ...values,
      name: values.name.trim(),
      description: values.description.trim(),
    }
    const nextErrors = validate(normalized)
    setLocalErrors(nextErrors)
    if (Object.keys(nextErrors).length === 0) {
      onSubmit(normalized)
    }
  }

  const shownErrors = { ...localErrors, ...errors }

  return (
    <form className="form" onSubmit={handleSubmit} noValidate>
      <Field label="Nome do projeto" htmlFor="project-name" required error={shownErrors.name}>
        <TextInput
          id="project-name"
          value={values.name}
          maxLength={120}
          autoFocus
          placeholder="Ex.: Migração do portal institucional"
          invalid={Boolean(shownErrors.name)}
          onChange={(event) => update('name', event.target.value)}
        />
      </Field>

      <Field
        label="Descrição"
        htmlFor="project-description"
        hint="Objetivo, escopo ou entregas esperadas."
        error={shownErrors.description}
      >
        <TextArea
          id="project-description"
          value={values.description}
          maxLength={2000}
          rows={4}
          placeholder="Descreva o que este projeto pretende entregar."
          invalid={Boolean(shownErrors.description)}
          onChange={(event) => update('description', event.target.value)}
        />
      </Field>

      <Field label="Status" htmlFor="project-status" required error={shownErrors.status}>
        <Select
          id="project-status"
          value={values.status}
          invalid={Boolean(shownErrors.status)}
          onChange={(event) => update('status', event.target.value as ProjectStatus)}
        >
          {(Object.keys(PROJECT_STATUS) as ProjectStatus[]).map((status) => (
            <option key={status} value={status}>
              {PROJECT_STATUS[status].label}
            </option>
          ))}
        </Select>
      </Field>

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

export function ProjectsPage() {
  const { notify } = useToast()

  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'' | ProjectStatus>('')
  const debouncedSearch = useDebouncedValue(search)

  const { data, loading, error, reload } = useApiQuery(
    () =>
      projectsApi.list({
        status: status || undefined,
        q: debouncedSearch.trim() || undefined,
      }),
    [status, debouncedSearch],
  )

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Project | null>(null)
  const [saving, setSaving] = useState(false)
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})
  const [details, setDetails] = useState<Project | null>(null)
  const [pendingDelete, setPendingDelete] = useState<Project | null>(null)
  const [deleting, setDeleting] = useState(false)

  const projects = data ?? []
  const hasFilters = search.trim() !== '' || status !== ''

  function openCreate() {
    setEditing(null)
    setFormErrors({})
    setFormOpen(true)
  }

  function openEdit(project: Project) {
    setEditing(project)
    setFormErrors({})
    setDetails(null)
    setFormOpen(true)
  }

  async function handleSubmit(values: ProjectInput) {
    setSaving(true)
    setFormErrors({})
    try {
      if (editing) {
        await projectsApi.update(editing.id, values)
        notify('success', `Projeto "${values.name}" atualizado.`)
      } else {
        await projectsApi.create(values)
        notify('success', `Projeto "${values.name}" criado.`)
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
      await projectsApi.remove(pendingDelete.id)
      notify('success', `Projeto "${pendingDelete.name}" excluído.`)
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
        eyebrow="Nexus Projects"
        title="Projetos e entregas"
        description="Cadastro real de projetos, com status e datas persistidos no banco local."
        badge={<Badge tone="muted">{loading && !data ? 'Carregando' : `${projects.length} ${projects.length === 1 ? 'projeto' : 'projetos'}`}</Badge>}
        actions={
          <Button variant="primary" icon={<Icon name="plus" size={16} />} onClick={openCreate}>
            Novo projeto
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
              placeholder="Buscar por nome ou descrição"
              aria-label="Buscar projetos"
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="toolbar__filters">
            <Select
              aria-label="Filtrar por status"
              value={status}
              onChange={(event) => setStatus(event.target.value as '' | ProjectStatus)}
            >
              <option value="">Todos os status</option>
              {(Object.keys(PROJECT_STATUS) as ProjectStatus[]).map((key) => (
                <option key={key} value={key}>
                  {PROJECT_STATUS[key].label}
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
            <h2 className="error-state__title">Não foi possível carregar os projetos</h2>
            <p className="error-state__text">{error}</p>
          </div>
          <Button variant="primary" onClick={reload}>
            Tentar novamente
          </Button>
        </Card>
      ) : loading && !data ? (
        <Card>
          <div className="skeleton-table" aria-hidden="true">
            {[0, 1, 2].map((row) => (
              <div className="skeleton-table__row" key={row}>
                <span className="skeleton skeleton--wide" />
                <span className="skeleton skeleton--short" />
                <span className="skeleton skeleton--short" />
              </div>
            ))}
          </div>
          <p className="sr-only" role="status">
            Carregando projetos.
          </p>
        </Card>
      ) : projects.length === 0 ? (
        hasFilters ? (
          <Card>
            <div className="filter-empty">
              <Icon name="search" size={22} />
              <p>Nenhum projeto corresponde aos filtros atuais.</p>
              <Button onClick={clearFilters}>Limpar filtros</Button>
            </div>
          </Card>
        ) : (
          <EmptyState
            icon={<Icon name="projects" size={26} />}
            title="Nenhum projeto cadastrado ainda."
            description="Projetos organizam o trabalho do escritório. O primeiro passo é criar um objetivo claro, com status e descrição."
            points={[
              'Nome e descrição do objetivo do projeto.',
              'Status: planejamento, em andamento, em espera ou concluído.',
              'Datas de criação e de última atualização automáticas.',
              'Edição e exclusão com confirmação obrigatória.',
            ]}
            footer={
              <>
                <Button variant="primary" icon={<Icon name="plus" size={16} />} onClick={openCreate}>
                  Criar primeiro projeto
                </Button>
                <span className="empty-state__hint">Os dados ficam em SQLite, nesta máquina.</span>
              </>
            }
          />
        )
      ) : (
        <Card>
          <CardHeader
            title="Projetos cadastrados"
            description="Ordenados pela última atualização."
          />
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th scope="col">Projeto</th>
                  <th scope="col">Status</th>
                  <th scope="col">Atualizado em</th>
                  <th scope="col" className="table-actions__head">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody>
                {projects.map((project) => (
                  <tr key={project.id}>
                    <td>
                      <button type="button" className="row-title" onClick={() => setDetails(project)}>
                        {project.name}
                      </button>
                      <p className="row-subtitle">{project.description || 'Sem descrição.'}</p>
                    </td>
                    <td>
                      <Badge tone={PROJECT_STATUS[project.status].tone} dot>
                        {PROJECT_STATUS[project.status].label}
                      </Badge>
                    </td>
                    <td className="cell-muted">{formatDateTime(project.updated_at)}</td>
                    <td>
                      <div className="table-actions">
                        <Button className="button--sm" onClick={() => setDetails(project)}>
                          Detalhes
                        </Button>
                        <Button className="button--sm" onClick={() => openEdit(project)}>
                          Editar
                        </Button>
                        <Button
                          className="button--sm button--danger-ghost"
                          onClick={() => setPendingDelete(project)}
                        >
                          Excluir
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {formOpen ? (
        <Modal
          open
          title={editing ? 'Editar projeto' : 'Novo projeto'}
          description={
            editing
              ? 'As alterações são validadas pelo backend antes de serem salvas.'
              : 'O projeto é salvo no banco local imediatamente após a confirmação.'
          }
          onClose={() => {
            if (!saving) setFormOpen(false)
          }}
        >
          <ProjectForm
            key={editing?.id ?? 'new'}
            initial={
              editing
                ? { name: editing.name, description: editing.description, status: editing.status }
                : EMPTY_FORM
            }
            submitLabel={editing ? 'Salvar alterações' : 'Criar projeto'}
            busy={saving}
            errors={formErrors}
            onSubmit={handleSubmit}
            onCancel={() => setFormOpen(false)}
          />
        </Modal>
      ) : null}

      {details ? (
        <Modal
          open
          title={details.name}
          description="Detalhes do projeto"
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
                Editar projeto
              </Button>
            </>
          }
        >
          <dl className="detail-grid">
            <div className="detail-grid__item detail-grid__item--full">
              <dt>Descrição</dt>
              <dd>{details.description || 'Nenhuma descrição informada.'}</dd>
            </div>
            <div className="detail-grid__item">
              <dt>Status</dt>
              <dd>
                <Badge tone={PROJECT_STATUS[details.status].tone} dot>
                  {PROJECT_STATUS[details.status].label}
                </Badge>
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
        </Modal>
      ) : null}

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Excluir projeto"
        message={
          <>
            Tem certeza de que deseja excluir <strong>{pendingDelete?.name}</strong>? O registro e
            seus dados serão removidos do banco local.
          </>
        }
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setPendingDelete(null)}
      />
    </div>
  )
}
