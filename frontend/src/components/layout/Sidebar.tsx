import { NAV_GROUPS } from '../../config/navigation'
import { BrandMark, Icon } from '../icons'

interface SidebarProps {
  path: string
  open: boolean
  onClose: () => void
}

export function Sidebar({ path, open, onClose }: SidebarProps) {
  return (
    <aside className={`sidebar${open ? ' is-open' : ''}`} aria-label="Navegação principal">
      <div className="sidebar__brand">
        <a className="brand" href="#/" aria-label="Nexus Office — início">
          <BrandMark size={36} />
          <span className="brand__text">
            <span className="brand__name">
              NEXUS<span className="brand__accent">OFFICE</span>
            </span>
            <span className="brand__tagline">Digital Office OS</span>
          </span>
        </a>
        <button type="button" className="icon-button sidebar__close" onClick={onClose} aria-label="Fechar menu">
          <Icon name="close" size={18} />
        </button>
      </div>

      <nav className="sidebar__nav">
        {NAV_GROUPS.map((group) => (
          <div className="nav-group" key={group.id}>
            <p className="nav-group__label">{group.label}</p>
            <ul className="nav-group__list">
              {group.items.map((item) => {
                const isActive = item.path === path
                return (
                  <li key={item.key}>
                    <a
                      className={`nav-link${isActive ? ' is-active' : ''}`}
                      href={item.path === '/' ? '#/' : `#${item.path}`}
                      aria-current={isActive ? 'page' : undefined}
                    >
                      <span className="nav-link__icon">
                        <Icon name={item.icon} size={18} />
                      </span>
                      <span className="nav-link__label">{item.label}</span>
                      {item.status === 'planned' ? (
                        <span className="nav-link__phase" title={`Funcional na Fase ${item.phase}`}>
                          F{item.phase}
                        </span>
                      ) : null}
                    </a>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="sidebar__footer">
        <div className="sidebar__status">
          <span className="sidebar__status-dot" aria-hidden="true" />
          <div className="sidebar__status-text">
            <strong>Dados locais ativos</strong>
            <span>SQLite · API em 127.0.0.1</span>
          </div>
        </div>
        <p className="sidebar__meta">v0.2.0 · Fase 2 — Persistência</p>
      </div>
    </aside>
  )
}
