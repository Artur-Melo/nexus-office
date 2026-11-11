import { PlannedModule } from '../components/PlannedModule'
import { Icon } from '../components/icons'

const MEMORY_TYPES = [
  {
    id: 'short',
    icon: 'clock' as const,
    title: 'Curto prazo',
    text: 'Contexto de uma tarefa em andamento, descartado ao final.',
  },
  {
    id: 'long',
    icon: 'memory' as const,
    title: 'Longo prazo',
    text: 'Decisões, preferências e fatos duráveis do escritório.',
  },
  {
    id: 'scope',
    icon: 'shield' as const,
    title: 'Escopo controlado',
    text: 'Memórias isoladas por agente, projeto ou globais.',
  },
]

export function MemoryPage() {
  return (
    <PlannedModule
      moduleKey="memory"
      title="Memória compartilhada"
      description="O que o escritório lembra: contexto entre agentes, decisões e histórico reutilizável."
      points={[
        'Memória de curto prazo por tarefa, sem poluir o histórico.',
        'Memória de longo prazo com escopo por agente, projeto ou global.',
        'Busca por palavras-chave e, depois, por similaridade semântica.',
        'Revisão, edição e expurgo pelo diretor — memória é dado sensível.',
        'Referências em vez de cópias, para reduzir tokens e duplicação.',
      ]}
      asideTitle="Tipos de memória"
      asideDescription="Três camadas previstas para a Fase 5"
      aside={
        <>
          <ul className="memory-list">
            {MEMORY_TYPES.map((type) => (
              <li className="memory-item" key={type.id}>
                <span className="memory-item__icon">
                  <Icon name={type.icon} size={16} />
                </span>
                <div>
                  <p className="memory-item__title">{type.title}</p>
                  <p className="memory-item__text">{type.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="aside-note">
            <Icon name="lock" size={15} />
            <p>
              Nada será lembrado sem registro explícito. O diretor poderá ver e apagar qualquer
              memória a qualquer momento.
            </p>
          </div>
        </>
      }
      asideFootnote="Não há memória armazenada: nenhum banco de dados está em uso nesta fase."
    />
  )
}
