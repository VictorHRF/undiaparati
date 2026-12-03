/**
 * LocalStorage: SOLO copia del último estado confirmado por el servidor,
 * preferencias de navegación y datos ligeros de recuperación.
 * Nunca es la fuente principal del progreso.
 */
import type { Adventure } from '../types/adventure'
import { parseAdventureState } from '../domain/stateSchema'
import type { AdventureState } from '../types/adventure'

const PREFIX = 'udpt:'

function safeGet(key: string): string | null {
  try {
    return localStorage.getItem(PREFIX + key)
  } catch {
    return null
  }
}

function safeSet(key: string, value: string): boolean {
  try {
    localStorage.setItem(PREFIX + key, value)
    return true
  } catch {
    return false // cuota llena o modo privado: no es crítico
  }
}

function safeRemove(key: string) {
  try {
    localStorage.removeItem(PREFIX + key)
  } catch {
    /* ignorar */
  }
}

export interface CachedSnapshot {
  adventure: Adventure
  state: AdventureState
  version: number
  updatedAt: string
  savedAt: number
}

export const stateCache = {
  load(adventureId: string): CachedSnapshot | null {
    const raw = safeGet(`cache:${adventureId}`)
    if (!raw) return null
    try {
      const parsed = JSON.parse(raw) as CachedSnapshot
      const state = parseAdventureState(parsed.state)
      if (!state || typeof parsed.version !== 'number' || !parsed.adventure) return null
      return { ...parsed, state }
    } catch {
      return null
    }
  },
  save(adventureId: string, snapshot: Omit<CachedSnapshot, 'savedAt'>) {
    safeSet(`cache:${adventureId}`, JSON.stringify({ ...snapshot, savedAt: Date.now() }))
  },
  clear(adventureId: string) {
    safeRemove(`cache:${adventureId}`)
  },
}

export const prefs = {
  get(key: string): string | null {
    return safeGet(`pref:${key}`)
  },
  set(key: string, value: string) {
    safeSet(`pref:${key}`, value)
  },
  remove(key: string) {
    safeRemove(`pref:${key}`)
  },
}

interface UrlEntry {
  url: string
  expiresAt: number
}

/** Caché de URLs firmadas para reutilizar la caché HTTP del navegador. */
export const signedUrlCache = {
  read(adventureId: string): Record<string, UrlEntry> {
    try {
      return JSON.parse(safeGet(`urls:${adventureId}`) ?? '{}') as Record<string, UrlEntry>
    } catch {
      return {}
    }
  },
  write(adventureId: string, entries: Record<string, UrlEntry>) {
    const now = Date.now()
    const fresh = Object.fromEntries(Object.entries(entries).filter(([, e]) => e.expiresAt > now))
    safeSet(`urls:${adventureId}`, JSON.stringify(fresh))
  },
  clear(adventureId: string) {
    safeRemove(`urls:${adventureId}`)
  },
}
