import { PlannedModule } from '../components/PlannedModule'
import { Icon } from '../components/icons'

const PROFILES = [
  { name: 'Programador', icon: 'terminal' as const },
  { name: 'Pesquisador', icon: 'search' as const },
  { name: 'Analista', icon: 'activity' as const },
  { name: 'Designer', icon: 'spark' as const },
  { name: 'Assistente', icon: 'user' as const },
  { name: 'Supervisor', icon: 'network' as const },
]

export function AgentsPage() {
  return (
    <PlannedModule
      moduleKey="agents"
      title="Quadro de agentes"
      description="Onde o diretor contrata, configura e acompanha os agentes do escritório digital."
      points={[
        'Cadastro de agentes com função, descrição e nível de autonomia.',
        'Modelo preferido e fallback por agente, definidos no Nexus Models.',
        'Ferramentas permitidas: arquivos, pesquisa, código e planilhas.',
        'Histórico de tarefas atribuídas e desempenho observado.',
        'Ativação e pausa imediatas — nunca execução sem aprovação.',
      ]}
      asideTitle="Perfis planejados"
      asideDescription="O quadro inicial previsto na visão do produto"
      aside={
        <>
          <ul className="chip-grid">
            {PROFILES.map((profile) => (
              <li className="chip" key={profile.name}>
                <Icon name={profile.icon} size={15} />
                {profile.name}
              </li>
            ))}
          </ul>
          <div className="aside-note">
            <Icon name="lock" size={15} />
            <p>
              Criar um agente não o coloca em execução. Toda tarefa exigirá aprovação do diretor,
              com permissões declaradas por ferramenta.
            </p>
          </div>
        </>
      }
      asideFootnote="Nenhum agente real existe neste momento; a lista é apenas a definição de perfis."
    />
  )
}
