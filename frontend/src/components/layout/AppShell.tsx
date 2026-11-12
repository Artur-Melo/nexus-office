import { useEffect, useState, type ReactNode } from 'react'
import { findModule } from '../../config/navigation'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

interface AppShellProps {
  path: string
  children: ReactNode
}

export function AppShell({ path, children }: AppShellProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const current = findModule(path)

  useEffect(() => {
    setMenuOpen(false)
  }, [path])

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  return (
    <div className="app-shell">
      <a
        className="skip-link"
        href="#conteudo"
        onClick={(event) => {
          // Evita alterar a rota por hash: o atalho apenas move o foco.
          event.preventDefault()
          document.getElementById('conteudo')?.focus()
        }}
      >
        Ir para o conteúdo
      </a>

      <Sidebar path={path} open={menuOpen} onClose={() => setMenuOpen(false)} />

      {menuOpen ? (
        <button
          type="button"
          className="scrim"
          aria-label="Fechar menu"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <div className="app-shell__body">
        <Topbar pageLabel={current?.shortLabel ?? 'Módulo'} onMenu={() => setMenuOpen(true)} />
        <main id="conteudo" className="content" tabIndex={-1}>
          {children}
        </main>
        <footer className="app-footer">
          <span>Nexus Office · v0.2.0 · Fase 2 — Persistência</span>
          <span>Interface local · dados salvos em SQLite</span>
        </footer>
      </div>
    </div>
  )
}
