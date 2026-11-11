import { Badge, Card, CardHeader, PageHeader } from '../components/ui'
import { Icon } from '../components/icons'
import { DEMO_NOTICE, PROVIDERS } from '../data/demo'

const MODEL_PROVIDERS = PROVIDERS.filter((provider) => provider.id === '9router' || provider.id === 'ollama')

const ENV_HINTS: Record<string, string> = {
  '9router': 'NINEROUTER_BASE_URL · NINEROUTER_API_KEY',
  ollama: 'OLLAMA_BASE_URL · OLLAMA_MODEL',
}

const ROUTING_RULES = [
  'Dados marcados como locais nunca saem da máquina.',
  'Tarefas simples começam pelo modelo local.',
  'Tarefas complexas usam a nuvem quando o orçamento permite.',
  'Falha de um provedor aciona o fallback, com registro do motivo.',
]

export function ModelsPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Nexus Models"
        title="Provedores e catálogo"
        description="Onde modelos locais e na nuvem serão descobertos, comparados e escolhidos."
        badge={<Badge tone="violet">Planejado · Fase 2</Badge>}
      />

      <div className="notice" role="status">
        <span className="notice__icon">
          <Icon name="shield" size={16} />
        </span>
        <p>
          <strong>Nenhuma verificação foi executada.</strong> Os estados abaixo são declarações do
          planejamento, não o resultado de uma conexão. {DEMO_NOTICE}
        </p>
      </div>

      <section aria-labelledby="providers-title">
        <h2 id="providers-title" className="sr-only">
          Provedores previstos
        </h2>
        <div className="provider-cards">
          {MODEL_PROVIDERS.map((provider) => (
            <Card key={provider.id} className="provider-card">
              <div className="provider-card__head">
                <span className="provider-card__icon">
                  <Icon name={provider.icon} size={20} />
                </span>
                <Badge tone={provider.state === 'planned' ? 'violet' : 'warning'}>{provider.stateLabel}</Badge>
              </div>
              <h3 className="provider-card__title">{provider.name}</h3>
              <p className="provider-card__kind">{provider.kind}</p>
              <p className="provider-card__detail">{provider.detail}</p>
              <div className="provider-card__env">
                <span>Variáveis previstas</span>
                <code>{ENV_HINTS[provider.id] ?? '—'}</code>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <Card>
        <CardHeader
          title="Catálogo de modelos"
          description="Será preenchido pela API de cada provedor — não por dados inventados"
          action={<Badge tone="muted">0 modelos</Badge>}
        />
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th scope="col">Modelo</th>
                <th scope="col">Provedor</th>
                <th scope="col">Contexto</th>
                <th scope="col">Custo</th>
                <th scope="col">Uso previsto</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td colSpan={6}>
                  <div className="table-empty">
                    <Icon name="models" size={20} />
                    <span>Nenhum modelo catalogado. O catálogo depende de conexão real com os provedores.</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </Card>

      <div className="planned-grid">
        <Card>
          <CardHeader title="Política de roteamento" description="Decisões explícitas, não automáticas nesta fase" />
          <ol className="rule-list">
            {ROUTING_RULES.map((rule, index) => (
              <li className="rule-item" key={rule}>
                <span className="rule-item__index">{String(index + 1).padStart(2, '0')}</span>
                <span>{rule}</span>
              </li>
            ))}
          </ol>
        </Card>

        <Card>
          <CardHeader title="O que será medido" description="Sem medição, “economia” seria só uma promessa" />
          <ul className="check-list">
            <li>
              <Icon name="check" size={15} />
              Tokens de entrada e saída por chamada
            </li>
            <li>
              <Icon name="check" size={15} />
              Latência e disponibilidade por provedor
            </li>
            <li>
              <Icon name="check" size={15} />
              Custo estimado por tarefa e por agente
            </li>
            <li>
              <Icon name="check" size={15} />
              Economia obtida ao preferir modelos locais
            </li>
          </ul>
          <p className="panel__footnote">
            Endpoint do 9Router previsto em <code>docs/05-modelos-locais-e-nuvem.md</code>. O modelo
            nativo do OpenCode não é usado como atalho.
          </p>
        </Card>
      </div>
    </div>
  )
}
