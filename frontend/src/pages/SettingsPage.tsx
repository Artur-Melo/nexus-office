import { Badge, Card, CardHeader, InfoRow, PageHeader } from '../components/ui'
import { Icon } from '../components/icons'

const apiBase = import.meta.env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000 (padrão)'

export function SettingsPage() {
  return (
    <div className="page">
      <PageHeader
        eyebrow="Settings"
        title="Configurações gerais"
        description="Referência do ambiente atual. Nesta fase, a tela é somente leitura."
        badge={<Badge tone="violet">Somente leitura</Badge>}
      />

      <div className="notice" role="status">
        <span className="notice__icon">
          <Icon name="lock" size={16} />
        </span>
        <p>
          <strong>Edição indisponível.</strong> Nenhuma configuração pode ser alterada pela
          interface. Credenciais nunca são exibidas — apenas os nomes das variáveis previstas em
          <code> .env.example</code>.
        </p>
      </div>

      <div className="settings-grid">
        <Card>
          <CardHeader title="Aplicação" description="Identidade e estado da instalação" />
          <InfoRow label="Nome" value="Nexus Office" />
          <InfoRow label="Versão" value={<code>0.1.0</code>} hint="Fase 1 — Fundação" />
          <InfoRow label="Idioma" value="Português (Brasil)" />
          <InfoRow label="Modo de dados" value={<Badge tone="warning">Demonstração</Badge>} />
        </Card>

        <Card>
          <CardHeader title="API local" description="Endereço previsto para o backend Python" />
          <InfoRow label="URL base" value={<code>{apiBase}</code>} />
          <InfoRow label="Bind padrão" value={<code>127.0.0.1:8000</code>} hint="Apenas loopback" />
          <InfoRow label="Documentação" value={<code>/docs</code>} hint="Swagger, quando ativo" />
          <InfoRow label="Consumo" value="Não iniciado" hint="Frontend ainda não chama a API" />
        </Card>

        <Card>
          <CardHeader title="Segurança" description="Práticas aplicadas desde a fundação" />
          <InfoRow label="Credenciais" value={<Badge tone="muted">Não configuradas</Badge>} />
          <InfoRow label="Segredos no Git" value={<Badge tone="success">Nenhum</Badge>} />
          <InfoRow label="Arquivo de ambiente" value={<code>.env</code>} hint="Ignorado pelo Git" />
          <InfoRow label="Telemetria" value="Nenhuma" />
        </Card>

        <Card>
          <CardHeader title="Aparência" description="Identidade visual atual" />
          <InfoRow label="Tema" value="Grafite escuro" hint="Azul e violeta" />
          <InfoRow label="Tipografia" value="Sistema (Segoe UI Variable / Inter)" />
          <InfoRow label="Densidade" value="Confortável" />
          <InfoRow label="Tema claro" value={<Badge tone="muted">Planejado</Badge>} />
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Variáveis de ambiente previstas"
          description="Definidas em .env.example, sem valores sensíveis"
        />
        <div className="env-grid">
          <div className="env-block">
            <p className="env-block__title">Backend</p>
            <ul className="env-list">
              <li><code>NEXUS_ENV</code></li>
              <li><code>NEXUS_HOST</code></li>
              <li><code>NEXUS_PORT</code></li>
              <li><code>NEXUS_DATABASE_URL</code></li>
            </ul>
          </div>
          <div className="env-block">
            <p className="env-block__title">Provedores</p>
            <ul className="env-list">
              <li><code>NINEROUTER_BASE_URL</code></li>
              <li><code>NINEROUTER_API_KEY</code></li>
              <li><code>OLLAMA_BASE_URL</code></li>
              <li><code>N8N_BASE_URL</code></li>
            </ul>
          </div>
          <div className="env-block">
            <p className="env-block__title">Frontend</p>
            <ul className="env-list">
              <li><code>VITE_API_BASE_URL</code></li>
              <li><code>VITE_DEMO_MODE</code></li>
            </ul>
          </div>
        </div>
      </Card>
    </div>
  )
}
