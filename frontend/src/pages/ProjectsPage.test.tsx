import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ProjectsPage } from './ProjectsPage'
import { ToastProvider } from '../components/ToastProvider'
import { ApiError, projectsApi } from '../lib/api'
import type { Project } from '../types/api'

vi.mock('../lib/api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../lib/api')>()
  return {
    ...actual,
    projectsApi: {
      list: vi.fn(),
      get: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
      remove: vi.fn(),
    },
  }
})

const PROJECT: Project = {
  id: 7,
  name: 'Portal 2026',
  description: 'Reestruturar o portal institucional.',
  status: 'active',
  created_at: '2026-11-10T10:00:00Z',
  updated_at: '2026-11-11T12:00:00Z',
}

function renderProjects() {
  return render(
    <ToastProvider>
      <ProjectsPage />
    </ToastProvider>,
  )
}

beforeEach(() => {
  vi.mocked(projectsApi.list).mockReset()
  vi.mocked(projectsApi.create).mockReset()
  vi.mocked(projectsApi.update).mockReset()
  vi.mocked(projectsApi.remove).mockReset()
})

describe('Nexus Projects', () => {
  it('exibe estado vazio quando não há projetos', async () => {
    vi.mocked(projectsApi.list).mockResolvedValue([])
    renderProjects()

    expect(await screen.findByText('Nenhum projeto cadastrado ainda.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Criar primeiro projeto' })).toBeInTheDocument()
    expect(projectsApi.list).toHaveBeenCalled()
  })

  it('valida o nome obrigatório antes de chamar a API', async () => {
    const user = userEvent.setup()
    vi.mocked(projectsApi.list).mockResolvedValue([])
    renderProjects()

    await user.click(await screen.findByRole('button', { name: 'Criar primeiro projeto' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Criar projeto' }))

    expect(await within(dialog).findByText('Informe o nome do projeto.')).toBeInTheDocument()
    expect(projectsApi.create).not.toHaveBeenCalled()
  })

  it('cria um projeto e mostra feedback de sucesso', async () => {
    const user = userEvent.setup()
    vi.mocked(projectsApi.list).mockResolvedValue([])
    vi.mocked(projectsApi.create).mockResolvedValue(PROJECT)
    renderProjects()

    await user.click(await screen.findByRole('button', { name: 'Criar primeiro projeto' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/Nome do projeto/), 'Portal 2026')
    await user.type(within(dialog).getByLabelText(/Descrição/), 'Reestruturar o portal institucional.')
    await user.click(within(dialog).getByRole('button', { name: 'Criar projeto' }))

    await waitFor(() =>
      expect(projectsApi.create).toHaveBeenCalledWith({
        name: 'Portal 2026',
        description: 'Reestruturar o portal institucional.',
        status: 'planning',
      }),
    )
    expect(await screen.findByText('Projeto "Portal 2026" criado.')).toBeInTheDocument()
  })

  it('lista projetos reais e permite editar', async () => {
    const user = userEvent.setup()
    vi.mocked(projectsApi.list).mockResolvedValue([PROJECT])
    vi.mocked(projectsApi.update).mockResolvedValue({ ...PROJECT, name: 'Portal 2027' })
    renderProjects()

    expect(await screen.findByText('Portal 2026')).toBeInTheDocument()
    const table = screen.getByRole('table')
    expect(within(table).getByText('Em andamento')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Editar' }))
    const dialog = await screen.findByRole('dialog')
    const nameField = within(dialog).getByLabelText(/Nome do projeto/)
    await user.clear(nameField)
    await user.type(nameField, 'Portal 2027')
    await user.click(within(dialog).getByRole('button', { name: 'Salvar alterações' }))

    await waitFor(() =>
      expect(projectsApi.update).toHaveBeenCalledWith(7, {
        name: 'Portal 2027',
        description: PROJECT.description,
        status: 'active',
      }),
    )
    expect(await screen.findByText('Projeto "Portal 2027" atualizado.')).toBeInTheDocument()
  })

  it('exige confirmação e exclui o projeto', async () => {
    const user = userEvent.setup()
    vi.mocked(projectsApi.list).mockResolvedValue([PROJECT])
    vi.mocked(projectsApi.remove).mockResolvedValue(undefined)
    renderProjects()

    const rowDelete = await screen.findByRole('button', { name: 'Excluir' })
    await user.click(rowDelete)

    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(/Esta ação não pode ser desfeita/)).toBeInTheDocument()
    await user.click(within(dialog).getByRole('button', { name: 'Excluir' }))

    await waitFor(() => expect(projectsApi.remove).toHaveBeenCalledWith(7))
    expect(await screen.findByText('Projeto "Portal 2026" excluído.')).toBeInTheDocument()
  })

  it('mostra erro e permite tentar novamente', async () => {
    vi.mocked(projectsApi.list)
      .mockRejectedValueOnce(new ApiError(500, 'internal_error', 'Erro interno.'))
      .mockResolvedValueOnce([])
    renderProjects()

    expect(await screen.findByText('Não foi possível carregar os projetos')).toBeInTheDocument()
    expect(screen.getByText('Erro interno.')).toBeInTheDocument()

    await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar novamente' }))

    expect(await screen.findByText('Nenhum projeto cadastrado ainda.')).toBeInTheDocument()
    expect(projectsApi.list).toHaveBeenCalledTimes(2)
  })
})
