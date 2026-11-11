import { PlannedModule } from '../components/PlannedModule'
import { Icon } from '../components/icons'

export function WorkflowsPage() {
  return (
    <PlannedModule
      moduleKey="workflows"
      title="Editor de automações"
      description="Fluxos visuais que conectam agentes, modelos e ações — desenhados como um grafo."
      points={[
        'Editor visual com React Flow: nós são etapas, arestas são transições.',
        'Ramificações, paralelismo e pontos de aprovação humana.',
        'Integração com n8n para sistemas externos (Fase 6).',
        'Execução supervisionada com histórico e diagnóstico de falhas.',
        'Versionamento das definições de fluxo.',
      ]}
      asideTitle="Prévia do editor"
      asideDescription="Ilustração do conceito — não é um editor funcional"
      aside={
        <>
          <div className="canvas-preview" aria-hidden="true">
            <div className="canvas-preview__grid" />
            <div className="flow-node flow-node--start">
              <span className="flow-node__tag">Entrada</span>
              Briefing do diretor
            </div>
            <span className="flow-connector" />
            <div className="flow-node flow-node--accent">
              <span className="flow-node__tag">Supervisor</span>
              Decompor e delegar
            </div>
            <span className="flow-connector" />
            <div className="flow-node">
              <span className="flow-node__tag">Especialista</span>
              Executar etapa
            </div>
            <span className="flow-connector" />
            <div className="flow-node flow-node--approval">
              <span className="flow-node__tag">Aprovação</span>
              Revisão do diretor
            </div>
          </div>
          <div className="aside-note">
            <Icon name="shield" size={15} />
            <p>
              O fluxo acima é apenas uma imagem do conceito. O editor real só será construído
              depois da orquestração no backend.
            </p>
          </div>
        </>
      }
      asideFootnote="React Flow e n8n não estão instalados nem integrados nesta fase."
    />
  )
}
