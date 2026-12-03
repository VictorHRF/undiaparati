import { createContext, useEffect, useState, type ReactNode } from 'react'
import type { ActionSource } from '../types/adventure'
import type { AppConfig } from '../lib/env'
import { AdventureStore } from './adventureStore'
import { SupabaseBackend } from '../services/supabaseBackend'
import { DemoBackend } from '../services/demoBackend'
import type { AdventureBackend } from '../services/backend'

export const AdventureContext = createContext<AdventureStore | null>(null)

export function createBackend(config: AppConfig): AdventureBackend {
  return config.mode === 'demo'
    ? new DemoBackend(config.adventureId)
    : new SupabaseBackend(config.supabaseUrl, config.supabaseKey, config.adventureId)
}

export function AdventureProvider({
  config,
  source,
  children,
  store: injected,
}: {
  config: AppConfig
  source: ActionSource
  children: ReactNode
  /** Solo para pruebas. */
  store?: AdventureStore
}) {
  const [store] = useState(() => injected ?? new AdventureStore(createBackend(config), source))
  useEffect(() => {
    store.start()
    return () => store.stop()
  }, [store])
  return <AdventureContext.Provider value={store}>{children}</AdventureContext.Provider>
}
