import { useCallback, useEffect, useRef, useState } from 'react'

interface QueryState<T> {
  data: T | null
  loading: boolean
  error: string | null
}

/**
 * Carrega dados da API com estados de carregamento, erro e recarga.
 *
 * Decisão: um hook pequeno e previsível em vez de uma biblioteca de cache.
 * A Fase 2 não exige cache global; adicionar complexidade agora atrapalharia.
 */
export function useApiQuery<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [state, setState] = useState<QueryState<T>>({ data: null, loading: true, error: null })
  const [reloadToken, setReloadToken] = useState(0)
  const loaderRef = useRef(loader)

  loaderRef.current = loader

  useEffect(() => {
    let cancelled = false
    setState((previous) => ({ ...previous, loading: true, error: null }))

    loaderRef.current().then(
      (data) => {
        if (!cancelled) setState({ data, loading: false, error: null })
      },
      (error: unknown) => {
        if (!cancelled) {
          setState({
            data: null,
            loading: false,
            error: error instanceof Error ? error.message : 'Não foi possível carregar os dados.',
          })
        }
      },
    )

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reloadToken, ...deps])

  const reload = useCallback(() => setReloadToken((token) => token + 1), [])

  return { ...state, reload }
}

/** Adia a atualização de um valor (usado na busca). */
export function useDebouncedValue<T>(value: T, delay = 350): T {
  const [debounced, setDebounced] = useState(value)

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delay)
    return () => window.clearTimeout(timer)
  }, [value, delay])

  return debounced
}
