import { useCallback, useState } from 'react'

/**
 * Paso visual local (p. ej. «ofrecer fotos» después de completar) que sobrevive
 * a cambiar de sección. Se guarda en sessionStorage: es solo navegación.
 */
export function useLocalStep<T extends string>(key: string, initial: T | null = null) {
  const storageKey = `udpt:step:${key}`
  const [value, setValue] = useState<T | null>(() => {
    try {
      return (sessionStorage.getItem(storageKey) as T | null) ?? initial
    } catch {
      return initial
    }
  })
  const set = useCallback(
    (next: T | null) => {
      setValue(next)
      try {
        if (next === null) sessionStorage.removeItem(storageKey)
        else sessionStorage.setItem(storageKey, next)
      } catch {
        /* ignorar */
      }
    },
    [storageKey],
  )
  return [value, set] as const
}
