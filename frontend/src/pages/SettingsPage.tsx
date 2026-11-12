import { Badge, Button, Card, CardHeader, InfoRow, PageHeader } from '../components/ui'
import { Icon } from '../components/icons'
import { useApiQuery } from '../hooks/useApiQuery'
import { getApiBaseUrl, systemApi } from '../lib/api'

export function SettingsPage() {
  const { data, loading, error, reload } = useApiQuery(() => systemApi.health(), [])

  const statusBadge = loading && !data ? (
    <Badge tone="muted">Verificando…</Badge>
  ) : error ? (
    <Badge tone="warning" dot>
      API indisponível
    </Badge>
  ) : (
    <Badge tone="success" dot>
      API local operacional
    </Badge>
  )

  return (
    <div className="page">
      <PageHeader
        eyebrow="Settings"
        title="Configurações gerais"
        description="Referência do ambiente atual, com o estado real da API local. A tela é somente leitura."
        badge={statusBadge}
        actions={
          <Button onClick={reload} icon={<Icon name="activity" size={15} />}>
            Verificar novamente
          </Button>
        }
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

      {error ? (
        <Card className="error-state">
          <span className="error-state__icon">
            <Icon name="shield" size={22} />
          </span>
          <div>
            <h2 className="error-state__title">Não foi possível consultar a API</h2>
            <p className="error-state__text">{error}</p>
          </div>
          <Button variant="primary" onClick={reload}>
            Tentar novamente
          </Button>
        </Card>
      ) : null}

      <div className="settings-grid">
        <Card>
          <CardHeader title="Aplicação" description="Identidade e estado da instalação" />
          <InfoRow label="Serviço" value={data?.service ?? 'Nexus Office API'} />
          <InfoRow
            label="Versão"
            value={<code>{data?.version ?? '—'}</code>}
            hint={data?.phase ?? 'Consultando a API'}
          />
          <InfoRow label="Idioma" value="Português (Brasil)" />
          <InfoRow
            label="Ambiente"
            value={<code>{data?.environment ?? '—'}</code>}
            hint="Definido por NEXUS_ENV"
          />
          <InfoRow
            label="Modo de dados"
            value={
              data ? (
                data.demo_mode ? (
                  <Badge tone="warning">Demonstração</Badge>
                ) : (
                  <Badge tone="success">Dados reais (SQLite)</Badge>
                )
              ) : (
                '—'
              )
            }
          />
        </Card>

        <Card>
          <CardHeader title="API local" description="Endereço consumido pelo frontend" />
          <InfoRow label="URL base" value={<code>{getApiBaseUrl()}</code>} />
          <InfoRow label="Bind padrão" value={<code>127.0.0.1:8000</code>} hint="Apenas loopback" />
          <InfoRow label="Documentação" value={<code>/docs</code>} hint="Swagger, quando ativo" />
          <InfoRow
            label="Banco de dados"
            value={
              data ? (
                <Badge
                  tone={data.dependencies.database === 'ok' ? 'success' : 'warning'}
                  dot
                >
                  {data.dependencies.database === 'ok' ? 'Conectado' : 'Com falha'}
                </Badge>
              ) : (
                '—'
              )
            }
            hint="Verificado com SELECT 1"
          />
          <InfoRow
            label="Consumo"
            value={
              data ? (
                <Badge tone="success">Ativo</Badge>
              ) : error ? (
                <Badge tone="warning">Indisponível</Badge>
              ) : (
                'Consultando…'
              )
            }
          />
        </Card>

        <Card>
          <CardHeader title="Segurança" description="Práticas aplicadas nesta fase" />
          <InfoRow label="Credenciais" value={<Badge tone="muted">Não configuradas</Badge>} />
          <InfoRow label="Segredos no Git" value={<Badge tone="success">Nenhum</Badge>} />
          <InfoRow label="Arquivo de ambiente" value={<code>.env</code>} hint="Ignorado pelo Git" />
          <InfoRow label="Telemetria" value="Nenhuma" />
          <InfoRow label="Origem permitida" value="Loopback (127.0.0.1)" hint="CORS restrito" />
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
              <li><code>NEXUS_CORS_ORIGINS</code></li>
              <li><code>NEXUS_DATABASE_URL</code></li>
            </ul>
          </div>
          <div className="env-block">
            <p className="env-block__title">Provedores (fases futuras)</p>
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
            </ul>
          </div>
        </div>
      </Card>
    </div>
  )
}
