import { useCallback, useContext, useRef, useState, useSyncExternalStore } from 'react'
import { AdventureContext } from '../context/AdventureContext'
import type { AdventureStore, DispatchResult, StoreSnapshot } from '../context/adventureStore'
import type { AdventureAction } from '../types/adventure'

export function useStore(): AdventureStore {
  const store = useContext(AdventureContext)
  if (!store) throw new Error('useStore debe usarse dentro de <AdventureProvider>')
  return store
}

export function useAdventure(): StoreSnapshot & { store: AdventureStore } {
  const store = useStore()
  const snap = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
  return { ...snap, store }
}

/**
 * Ejecuta acciones evitando pulsaciones duplicadas: mientras una acción está
 * en curso, `pending` es true y las nuevas llamadas se ignoran.
 */
export function useAction() {
  const store = useStore()
  const [pending, setPending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const busy = useRef(false)
  const run = useCallback(
    async (action: AdventureAction): Promise<DispatchResult> => {
      if (busy.current) return { ok: false, code: 'BUSY', benign: true }
      busy.current = true
      setPending(true)
      setError(null)
      try {
        const res = await store.dispatch(action)
        if (!res.ok && !res.benign) setError(res.message ?? 'Ocurrió un error.')
        return res
      } finally {
        busy.current = false
        setPending(false)
      }
    },
    [store],
  )
  return { run, pending, error, clearError: () => setError(null) }
}
