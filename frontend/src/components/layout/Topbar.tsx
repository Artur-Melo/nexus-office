import { Badge } from '../ui'
import { Icon } from '../icons'

interface TopbarProps {
  pageLabel: string
  onMenu: () => void
}

export function Topbar({ pageLabel, onMenu }: TopbarProps) {
  return (
    <header className="topbar">
      <div className="topbar__left">
        <button type="button" className="icon-button topbar__menu" onClick={onMenu} aria-label="Abrir menu">
          <Icon name="menu" size={20} />
        </button>
        <div className="topbar__context">
          <span className="topbar__product">Nexus Office</span>
          <span className="topbar__separator" aria-hidden="true">
            /
          </span>
          <span className="topbar__page">{pageLabel}</span>
        </div>
      </div>

      <div className="topbar__actions">
        <button
          type="button"
          className="search-trigger"
          disabled
          title="A busca global será habilitada em uma fase futura"
        >
          <Icon name="search" size={16} />
          <span className="search-trigger__label">Buscar no escritório</span>
          <kbd className="search-trigger__kbd">em breve</kbd>
        </button>

        <Badge tone="muted" dot className="topbar__env">
          Ambiente local
        </Badge>

        <div className="topbar__user" title="Sessão local do diretor">
          <span className="avatar" aria-hidden="true">
            D
          </span>
          <span className="topbar__user-text">
            <strong>Diretor</strong>
            <span>Sessão local</span>
          </span>
        </div>
      </div>
    </header>
  )
}
