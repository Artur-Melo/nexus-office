import { useCallback, useEffect, useState } from 'react'

export const DEFAULT_PATH = '/'

function readPath(): string {
  const raw = window.location.hash.replace(/^#/, '')
  if (raw === '' || raw === '/') return DEFAULT_PATH
  return raw.startsWith('/') ? raw : `/${raw}`
}

/**
 * Roteador mínimo baseado em hash.
 *
 * Decisão: a Fase 1 tem telas estáticas e não precisa de parâmetros de rota.
 * Um roteador por hash evita dependência extra e funciona em hospedagem estática.
 * Se o projeto exigir rotas aninhadas ou parâmetros, substituir aqui por
 * react-router-dom mantendo a mesma assinatura de `useRoute`.
 */
export function useRoute(): { path: string; navigate: (to: string) => void } {
  const [path, setPath] = useState<string>(readPath)

  useEffect(() => {
    const onHashChange = () => setPath(readPath())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' })
  }, [path])

  const navigate = useCallback((to: string) => {
    const target = to === '/' ? '#/' : `#${to}`
    if (window.location.hash === target) {
      setPath(readPath())
      return
    }
    window.location.hash = target
  }, [])

  return { path, navigate }
}
