import { Button, Card, PageHeader } from '../components/ui'
import { Icon } from '../components/icons'

export function NotFoundPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Nexus Office"
        title="Página não encontrada"
        description="A rota solicitada não existe neste protótipo. Use a navegação lateral para voltar ao painel."
      />
      <Card className="not-found">
        <span className="not-found__code" aria-hidden="true">
          404
        </span>
        <p className="not-found__text">
          O endereço informado não corresponde a nenhum módulo conhecido.
        </p>
        <Button variant="primary" onClick={() => onNavigate('/')} icon={<Icon name="hq" size={16} />}>
          Voltar ao Nexus HQ
        </Button>
      </Card>
    </div>
  )
}
