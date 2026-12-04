/**
 * Store compartido de la aventura.
 *
 * Supabase es la fuente definitiva:
 *  - Carga inicial: caché local (solo para mostrar algo) → consulta → suscripción
 *    Realtime → consulta de reconciliación.
 *  - Cada acción se envía al RPC con un action_id único y la versión conocida.
 *    El estado local se actualiza SOLO con la respuesta del servidor.
 *  - Conflicto de versión: se toma el estado más reciente y se reintenta
 *    automáticamente solo si la parte del estado que importa para la decisión
 *    no cambió; si cambió, se pide confirmar de nuevo.
 *  - Se ignoran actualizaciones con versión antigua.
 *  - Reconciliación al recuperar internet, al volver a la pestaña, al
 *    reconectar Realtime y cada 60 s.
 */
import { HOME_ACTIVITY_IDS } from '../types/adventure'
import type {
  ActionSource,
  Adventure,
  AdventureAction,
  AdventureEvent,
  AdventureState,
  SyncStatus,
} from '../types/adventure'
import type { Memory } from '../types/memory'
import { parseAdventureState } from '../domain/stateSchema'
import { validateAction } from '../domain/adventureRules'
import { friendlyError } from '../domain/errors'
import { BackendError, type ActionResponse, type AdventureBackend, type RealtimeStatus, type StateUpdate } from '../services/backend'
import { signedUrlCache, stateCache } from '../services/localStorageService'
import { UploadQueue, type EnqueueTarget, type PendingUploadView } from '../services/uploadQueueService'

export interface StoreSnapshot {
  status: SyncStatus
  adventure: Adventure | null
  state: AdventureState | null
  version: number
  updatedAt: string | null
  /** true mientras lo mostrado viene de la caché local y no del servidor. */
  fromCache: boolean
  /** Error que impide cargar la aventura (configuración, aventura inexistente…). */
  fatalError: { message: string; detail?: string } | null
  lastError: string | null
  lastSyncedAt: number | null
  realtime: RealtimeStatus
  online: boolean
  saving: boolean
  memories: Memory[]
  memoriesLoaded: boolean
  memoriesError: string | null
  urls: Record<string, string>
  events: AdventureEvent[]
  pendingUploads: PendingUploadView[]
}

export interface DispatchResult {
  ok: boolean
  /** Código técnico (para el admin). */
  code?: string
  /** Mensaje amigable. */
  message?: string
  /** El error es inocuo (p. ej. la acción ya estaba hecha). */
  benign?: boolean
}

const DECISION_ACTIONS = new Set<AdventureAction['type']>([
  'DRAW_HOME_ACTIVITY',
  'REVEAL_RANDOM_CARD',
  'SELECT_REVEALED_OPTION',
  'CONFIRM_OUTDOOR_SELECTION',
  'SELECT_FOOD',
  'CHANGE_FOOD_SELECTION',
  'CONFIRM_FOOD_SELECTION',
  'ADMIN_OVERRIDE_SELECTION',
  'ADMIN_REOPEN_SELECTION',
  'ADMIN_RESET_PROGRESS',
  'ADMIN_RESTORE_STATE',
])

/** Parte del estado que el usuario «vio» al decidir. Si cambia, hay que reconfirmar. */
export function relevantSlice(action: AdventureAction, s: AdventureState): string {
  switch (action.type) {
    case 'DRAW_HOME_ACTIVITY':
      // Si otra acción ya sorteó o cambió las actividades pendientes, no se reintenta a ciegas.
      return JSON.stringify([s.currentActivityId, s.chapters.home.status, HOME_ACTIVITY_IDS.map((a) => s.activities[a].status)])
    case 'REVEAL_RANDOM_CARD':
    case 'SELECT_REVEALED_OPTION':
    case 'CONFIRM_OUTDOOR_SELECTION':
      return JSON.stringify([s.outdoor.revealed, s.outdoor.confirmed, s.outdoor.deck, s.disabledActivities, s.outdoor.wildcards.granted - s.outdoor.wildcards.used > 0])
    case 'SELECT_FOOD':
    case 'CHANGE_FOOD_SELECTION':
    case 'CONFIRM_FOOD_SELECTION':
      return JSON.stringify([s.lunch.selected, s.lunch.confirmed, s.disabledFoodOptions, s.lunch.wildcards.granted - s.lunch.wildcards.used > 0])
    case 'ADMIN_OVERRIDE_SELECTION':
    case 'ADMIN_REOPEN_SELECTION':
      return JSON.stringify(action.kind === 'outdoor' ? [s.outdoor, s.activities.outdoor] : [s.lunch, s.activities.lunch])
    default:
      return JSON.stringify(s)
  }
}

const BENIGN = new Set(['ALREADY_DONE'])

/** El error no requiere mensaje: la pantalla se actualiza sola con el estado vigente. */
const isBenign = (code: string, action: AdventureAction) =>
  BENIGN.has(code) || (action.type === 'DRAW_HOME_ACTIVITY' && code === 'ACTIVITY_IN_PROGRESS')
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

export class AdventureStore {
  readonly backend: AdventureBackend
  readonly source: ActionSource
  private listeners = new Set<() => void>()
  private snap: StoreSnapshot
  private confirmedVersion = 0
  private unsubscribeRealtime: (() => void) | null = null
  private teardown: (() => void)[] = []
  private memoriesTimer: ReturnType<typeof setTimeout> | null = null
  private queueChain: Promise<unknown> = Promise.resolve()
  private started = false
  private urlEntries: Record<string, { url: string; expiresAt: number }>
  readonly uploads: UploadQueue

  constructor(backend: AdventureBackend, source: ActionSource) {
    this.backend = backend
    this.source = source
    const persistUrls = backend.mode === 'supabase'
    this.urlEntries = persistUrls ? signedUrlCache.read(backend.adventureId) : {}
    const cached = stateCache.load(backend.adventureId)
    this.snap = {
      status: 'loading',
      adventure: cached?.adventure ?? null,
      state: cached?.state ?? null,
      version: cached?.version ?? 0,
      updatedAt: cached?.updatedAt ?? null,
      fromCache: !!cached,
      fatalError: null,
      lastError: null,
      lastSyncedAt: null,
      realtime: 'connecting',
      online: typeof navigator === 'undefined' ? true : navigator.onLine,
      saving: false,
      memories: [],
      memoriesLoaded: false,
      memoriesError: null,
      urls: Object.fromEntries(Object.entries(this.urlEntries).map(([k, v]) => [k, v.url])),
      events: [],
      pendingUploads: [],
    }
    this.uploads = new UploadQueue(backend, {
      source,
      getEpoch: () => this.snap.state?.memoryEpoch ?? 0,
      onChange: (pendingUploads) => this.set({ pendingUploads }),
      onUploaded: () => this.scheduleMemoriesRefresh(150),
    })
  }

  // ───────────── Suscripción para React (useSyncExternalStore) ─────────────
  subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }
  getSnapshot = () => this.snap

  private set(patch: Partial<StoreSnapshot>) {
    const next = { ...this.snap, ...patch }
    next.status = this.computeStatus(next)
    this.snap = next
    for (const l of this.listeners) l()
  }

  private computeStatus(s: StoreSnapshot): SyncStatus {
    if (!s.online) return 'offline'
    if (s.saving) return 'saving'
    if (!s.lastSyncedAt) return s.lastError ? 'error' : 'loading'
    if (s.lastError) return 'error'
    if (s.realtime !== 'connected') return 'reconnecting'
    return 'synced'
  }

  // ───────────── Ciclo de vida ─────────────
  start() {
    if (this.started) return
    this.started = true
    const onOnline = () => {
      this.set({ online: true })
      void this.refresh()
    }
    const onOffline = () => this.set({ online: false })
    const onVisible = () => {
      if (document.visibilityState === 'visible') void this.refresh()
    }
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('pageshow', onVisible)
    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') void this.refresh({ quiet: true })
    }, 60_000)
    this.teardown.push(() => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('pageshow', onVisible)
      clearInterval(interval)
    })

    void this.refresh().then(() => {
      this.connectRealtime()
      void this.refreshMemories()
      void this.uploads.init()
    })
  }

  stop() {
    this.started = false
    this.unsubscribeRealtime?.()
    this.unsubscribeRealtime = null
    for (const t of this.teardown) t()
    this.teardown = []
    this.uploads.dispose()
    if (this.memoriesTimer) clearTimeout(this.memoriesTimer)
  }

  private connectRealtime() {
    this.unsubscribeRealtime?.()
    let wasConnected = false
    this.unsubscribeRealtime = this.backend.subscribe({
      onState: (u) => this.applyUpdate(u, 'realtime'),
      onMemoriesChanged: () => this.scheduleMemoriesRefresh(300),
      onEvent: (ev) => this.set({ events: [ev, ...this.snap.events.filter((e) => e.id !== ev.id)].slice(0, 200) }),
      onStatus: (realtime) => {
        this.set({ realtime })
        // Al (re)conectar se reconcilia lo ocurrido mientras no había suscripción.
        if (realtime === 'connected') {
          if (wasConnected || this.snap.lastSyncedAt) void this.refresh({ quiet: true })
          wasConnected = true
          void this.uploads.process()
        }
      },
    })
  }

  // ───────────── Estado ─────────────
  private applyUpdate(u: StateUpdate & { adventure?: Adventure }, origin: 'fetch' | 'realtime' | 'action'): boolean {
    // Ignorar versiones antiguas. Una consulta completa puede reemplazar la caché.
    if (u.version < this.confirmedVersion) return false
    if (u.version === this.confirmedVersion && origin !== 'fetch' && !this.snap.fromCache) return false
    const state = parseAdventureState(u.state)
    if (!state) {
      this.set({ lastError: 'El servidor envió un estado con formato inválido.' })
      return false
    }
    const memoryEpochChanged = this.snap.state && this.snap.state.memoryEpoch !== state.memoryEpoch
    this.confirmedVersion = u.version
    const adventure = u.adventure ?? this.snap.adventure
    this.set({
      state,
      version: u.version,
      updatedAt: u.updatedAt || this.snap.updatedAt,
      adventure,
      fromCache: false,
      lastSyncedAt: Date.now(),
      lastError: null,
      fatalError: null,
    })
    if (adventure) stateCache.save(this.backend.adventureId, { adventure, state, version: u.version, updatedAt: u.updatedAt })
    if (memoryEpochChanged) {
      void this.uploads.clearAll()
      this.scheduleMemoriesRefresh(0)
    }
    return true
  }

  async refresh(opts: { quiet?: boolean } = {}): Promise<boolean> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.set({ online: false })
      return false
    }
    try {
      const snap = await this.backend.fetchSnapshot()
      this.applyUpdate({ state: snap.state, version: snap.version, updatedAt: snap.updatedAt, adventure: snap.adventure }, 'fetch')
      return true
    } catch (e) {
      const err = e as BackendError
      if (err instanceof BackendError && (err.code === 'NOT_FOUND' || err.code === 'PERMISSION' || err.code === 'INVALID_RESPONSE') && !this.snap.lastSyncedAt) {
        this.set({ fatalError: { message: err.message, detail: err.detail }, lastError: err.message })
      } else if (!opts.quiet || !this.snap.lastSyncedAt) {
        this.set({ lastError: err?.message ?? 'Error de sincronización' })
      }
      return false
    }
  }

  /**
   * Envía una acción al servidor. Serializa las acciones de este dispositivo,
   * reutiliza el mismo action_id en los reintentos (idempotencia) y maneja
   * conflictos de versión.
   */
  dispatch(action: AdventureAction): Promise<DispatchResult> {
    const run = () => this.dispatchNow(action)
    const p = this.queueChain.then(run, run)
    this.queueChain = p.catch(() => undefined)
    return p
  }

  private async dispatchNow(action: AdventureAction): Promise<DispatchResult> {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      this.set({ online: false })
      return { ok: false, code: 'OFFLINE', message: friendlyError('OFFLINE') }
    }
    if (!this.snap.state) {
      await this.refresh()
      if (!this.snap.state) return { ok: false, code: 'NETWORK', message: friendlyError('NETWORK') }
    }
    // Validación local; si falla, se consulta el servidor por si la copia local estaba atrasada.
    let localError = validateAction(this.snap.state!, action)
    if (localError) {
      await this.refresh({ quiet: true })
      localError = this.snap.state ? validateAction(this.snap.state, action) : localError
      if (localError) {
        return { ok: false, code: localError.code, message: friendlyError(localError.code), benign: isBenign(localError.code, action) }
      }
    }

    const { type, ...payload } = action as AdventureAction & Record<string, unknown>
    const actionId = crypto.randomUUID()
    const baseSlice = relevantSlice(action, this.snap.state!)
    this.set({ saving: true })
    try {
      let networkAttempts = 0
      let conflictAttempts = 0
      for (;;) {
        let res: ActionResponse
        try {
          res = await this.backend.applyAction({ actionId, type, payload, expectedVersion: this.confirmedVersion || null, source: this.source })
        } catch (e) {
          if (e instanceof BackendError && e.code === 'NETWORK' && networkAttempts < 2) {
            networkAttempts++
            await sleep(700 * networkAttempts)
            continue // mismo action_id → si ya se aplicó, el servidor responde «duplicate»
          }
          this.set({ lastError: (e as Error).message })
          void this.refresh({ quiet: true })
          const code = e instanceof BackendError ? e.code : 'UNKNOWN'
          return { ok: false, code, message: friendlyError(code === 'NETWORK' ? 'NETWORK' : 'UNKNOWN') }
        }

        if (res.state && typeof res.version === 'number') {
          this.applyUpdate({ state: res.state, version: res.version, updatedAt: res.updatedAt ?? '' }, 'action')
        }
        if (res.ok) return { ok: true }

        if (res.error === 'VERSION_CONFLICT' && conflictAttempts < 3) {
          conflictAttempts++
          const latest = this.snap.state!
          const stillValid = !validateAction(latest, action)
          const sameView = !DECISION_ACTIONS.has(action.type) || relevantSlice(action, latest) === baseSlice
          if (stillValid && sameView) continue // seguro reintentar con la versión nueva
          if (!stillValid) {
            const err = validateAction(latest, action)!
            return { ok: false, code: err.code, message: friendlyError(err.code), benign: isBenign(err.code, action) }
          }
          return { ok: false, code: 'STALE', message: friendlyError('STALE') }
        }
        const code = res.error ?? 'UNKNOWN'
        return { ok: false, code, message: res.message && this.source === 'admin' ? res.message : friendlyError(code), benign: isBenign(code, action) }
      }
    } finally {
      this.set({ saving: false })
    }
  }

  async resetFull(confirmation: string): Promise<DispatchResult> {
    if (!navigator.onLine) return { ok: false, code: 'OFFLINE', message: friendlyError('OFFLINE') }
    this.set({ saving: true })
    try {
      const res = await this.backend.resetFull(crypto.randomUUID(), confirmation, this.confirmedVersion || null)
      if (res.state && typeof res.version === 'number') this.applyUpdate({ state: res.state, version: res.version, updatedAt: res.updatedAt ?? '' }, 'action')
      if (!res.ok) return { ok: false, code: res.error, message: res.message ?? friendlyError(res.error) }
      await this.uploads.clearAll()
      if (res.paths?.length) {
        for (let i = 0; i < res.paths.length; i += 100) await this.backend.removeFiles(res.paths.slice(i, i + 100)).catch(() => {})
      }
      // Limpieza adicional de archivos sin metadatos.
      const orphans = await this.backend.listOrphans().catch(() => [])
      if (orphans.length) await this.backend.removeFiles(orphans).catch(() => {})
      signedUrlCache.clear(this.backend.adventureId)
      this.urlEntries = {}
      this.set({ urls: {} })
      await this.refreshMemories()
      return { ok: true }
    } catch (e) {
      return { ok: false, code: 'NETWORK', message: (e as Error).message }
    } finally {
      this.set({ saving: false })
    }
  }

  // ───────────── Recuerdos ─────────────
  private scheduleMemoriesRefresh(delay: number) {
    if (this.memoriesTimer) clearTimeout(this.memoriesTimer)
    this.memoriesTimer = setTimeout(() => void this.refreshMemories(), delay)
  }

  async refreshMemories() {
    try {
      const memories = await this.backend.listMemories()
      this.set({ memories, memoriesLoaded: true, memoriesError: null })
      await this.ensureUrls(memories.map((m) => m.thumbnailPath ?? m.storagePath))
    } catch (e) {
      this.set({ memoriesError: (e as Error).message, memoriesLoaded: true })
    }
  }

  /** Obtiene (y cachea) URLs de lectura para las rutas indicadas. */
  async ensureUrls(paths: string[]): Promise<Record<string, string>> {
    const now = Date.now()
    const missing = [...new Set(paths)].filter((p) => !this.urlEntries[p] || this.urlEntries[p].expiresAt - now < 24 * 3600 * 1000)
    if (missing.length) {
      try {
        const fresh = await this.backend.getUrls(missing)
        this.urlEntries = { ...this.urlEntries, ...fresh }
        if (this.backend.mode === 'supabase') signedUrlCache.write(this.backend.adventureId, this.urlEntries)
        this.set({ urls: Object.fromEntries(Object.entries(this.urlEntries).map(([k, v]) => [k, v.url])) })
      } catch {
        /* se reintentará en la siguiente actualización */
      }
    }
    return this.snap.urls
  }

  async loadEvents(limit = 100) {
    try {
      const events = await this.backend.listEvents(limit)
      this.set({ events })
    } catch (e) {
      this.set({ lastError: (e as Error).message })
    }
  }

  addPhotos(files: File[], target: EnqueueTarget) {
    return this.uploads.enqueue(files, target)
  }

  async updateDescription(id: string, description: string): Promise<DispatchResult> {
    try {
      const res = await this.backend.updateMemoryDescription(id, description, this.source)
      if (!res.ok) return { ok: false, code: res.error, message: friendlyError(res.error) }
      this.set({ memories: this.snap.memories.map((m) => (m.id === id && res.memory ? res.memory : m)) })
      return { ok: true }
    } catch (e) {
      return { ok: false, code: 'NETWORK', message: (e as Error).message }
    }
  }

  async deleteMemory(id: string): Promise<DispatchResult> {
    try {
      const res = await this.backend.deleteMemory(id, this.source)
      if (!res.ok) return { ok: false, code: res.error, message: friendlyError(res.error) }
      this.set({ memories: this.snap.memories.filter((m) => m.id !== id) })
      if (res.paths.length) await this.backend.removeFiles(res.paths).catch(() => {})
      return { ok: true }
    } catch (e) {
      return { ok: false, code: 'NETWORK', message: (e as Error).message }
    }
  }

  async cleanOrphans(): Promise<{ removed: number; error?: string }> {
    try {
      const orphans = await this.backend.listOrphans()
      if (orphans.length) await this.backend.removeFiles(orphans)
      return { removed: orphans.length }
    } catch (e) {
      return { removed: 0, error: (e as Error).message }
    }
  }
}
