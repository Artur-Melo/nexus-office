import { PlannedModule } from '../components/PlannedModule'
import { Icon } from '../components/icons'

const COLUMNS = ['A fazer', 'Em andamento', 'Concluído']

export function ProjectsPage() {
  return (
    <PlannedModule
      moduleKey="projects"
      title="Projetos e tarefas"
      description="Onde o trabalho é organizado: objetivos, prioridades, responsáveis e entregas."
      points={[
        'Projetos com objetivo, prazo e status.',
        'Tarefas com prioridade, dependências e agente responsável.',
        'Visões em lista e em quadro (kanban).',
        'Artefatos gerados e histórico de execução por tarefa.',
        'Fila de aprovação do diretor antes de qualquer entrega externa.',
      ]}
      asideTitle="Estrutura prevista"
      asideDescription="Prévia ilustrativa do quadro de tarefas"
      aside={
        <>
          <div className="kanban-preview" aria-hidden="true">
            {COLUMNS.map((label) => (
              <div className="kanban-preview__column" key={label}>
                <div className="kanban-preview__head">
                  <span>{label}</span>
                  <span className="kanban-preview__count">0</span>
                </div>
                <div className="kanban-preview__slot">Tarefa de exemplo (demo)</div>
              </div>
            ))}
          </div>
          <p className="preview-caption">
            Colunas ilustrativas — nenhuma tarefa real é criada ou armazenada.
          </p>
          <div className="aside-note">
            <Icon name="clock" size={15} />
            <p>
              A persistência de projetos e tarefas entra na Fase 2, junto com o banco SQLite.
            </p>
          </div>
        </>
      }
      asideFootnote="Não há projetos reais cadastrados; nenhum dado é salvo neste momento."
    />
  )
}
