/**
 * MODO DEMOSTRACIÓN LOCAL (VITE_DEMO_MODE=true)
 * Emula el backend dentro de ESTE navegador para probar la experiencia sin
 * Supabase: mismo reductor de reglas, versión e idempotencia, sincronización
 * entre pestañas con BroadcastChannel y fotos en IndexedDB.
 * No sincroniza entre dispositivos. No usar para el cumpleaños real.
 */
import type { ActionSource, Adventure, AdventureEvent, AdventureSnapshot, AdventureState } from '../types/adventure'
import type { Memory } from '../types/memory'
import { applyAction, DomainError } from '../domain/adventureRules'
import { createInitialState } from '../domain/initialState'
import { createStore } from '../lib/indexedDb'
import { adventureConfig } from '../config/adventure'
import type {
  ActionRequest,
  ActionResponse,
  AdventureBackend,
  MemoryInput,
  MemoryResponse,
  RealtimeHandlers,
} from './backend'

const KEY = 'udpt-demo:'
const DB = 'udpt-demo'
const files = createStore<Blob>(DB, 'files', ['files', 'memories'])
const memoriesStore = createStore<Memory>(DB, 'memories', ['files', 'memories'])

interface DemoSnapshot {
  state: AdventureState
  version: number
  updatedAt: string
}

const read = <T,>(k: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(KEY + k)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}
const write = (k: string, v: unknown) => localStorage.setItem(KEY + k, JSON.stringify(v))

async function withLock<T>(fn: () => Promise<T>): Promise<T> {
  const locks = (navigator as Navigator & { locks?: LockManager }).locks
  if (locks?.request) return locks.request('udpt-demo', fn) as Promise<T>
  return fn()
}

export class DemoBackend implements AdventureBackend {
  readonly mode = 'demo' as const
  readonly adventureId: string
  private channel: BroadcastChannel | null = typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel('udpt-demo') : null
  private localListeners = new Set<(msg: { kind: string; payload?: unknown }) => void>()
  private objectUrls = new Map<string, string>()

  constructor(adventureId: string) {
    this.adventureId = adventureId
    if (!read<DemoSnapshot | null>('snapshot', null)) {
      write('snapshot', { state: createInitialState(), version: 1, updatedAt: new Date().toISOString() })
    }
  }

  private emit(kind: string, payload?: unknown) {
    this.channel?.postMessage({ kind, payload })
    for (const l of this.localListeners) l({ kind, payload })
  }

  private adventure(): Adventure {
    const now = new Date().toISOString()
    return {
      id: this.adventureId,
      title: `${adventureConfig.appName} — DEMO`,
      recipient: adventureConfig.recipient,
      eventDate: adventureConfig.eventDate,
      isTest: true,
      createdAt: now,
      updatedAt: now,
    }
  }

  async fetchSnapshot(): Promise<AdventureSnapshot> {
    const snap = read<DemoSnapshot>('snapshot', { state: createInitialState(), version: 1, updatedAt: new Date().toISOString() })
    return { adventure: this.adventure(), ...snap }
  }

  private pushEvent(ev: Omit<AdventureEvent, 'id' | 'adventureId' | 'createdAt'>) {
    const events = read<AdventureEvent[]>('events', [])
    const full: AdventureEvent = { ...ev, id: crypto.randomUUID(), adventureId: this.adventureId, createdAt: new Date().toISOString() }
    write('events', [full, ...events].slice(0, 300))
    this.emit('event', full)
    return full
  }

  applyAction(req: ActionRequest): Promise<ActionResponse> {
    return withLock(async () => {
      const snap = read<DemoSnapshot>('snapshot', { state: createInitialState(), version: 1, updatedAt: '' })
      const events = read<AdventureEvent[]>('events', [])
      if (events.some((e) => e.actionId === req.actionId)) return { ok: true, duplicate: true, ...snap }
      if (req.expectedVersion !== null && req.expectedVersion !== snap.version) {
        return { ok: false, error: 'VERSION_CONFLICT', message: 'El estado cambió.', ...snap }
      }
      const now = new Date().toISOString()
      let next: AdventureState
      try {
        next = applyAction(snap.state, { type: req.type, ...req.payload } as never, { now })
      } catch (e) {
        if (e instanceof DomainError) return { ok: false, error: e.code, message: e.message, ...snap }
        throw e
      }
      const updated: DemoSnapshot = { state: next, version: snap.version + 1, updatedAt: now }
      write('snapshot', updated)
      // Igual que apply_action en SQL: el resultado del sorteo queda en el historial.
      const payload =
        req.type === 'DRAW_HOME_ACTIVITY'
          ? { ...req.payload, _result: { activityId: next.currentActivityId, round: next.mystery?.homeRounds.at(-1)?.round ?? null } }
          : req.payload
      this.pushEvent({ actionId: req.actionId, eventType: req.type, payload, source: req.source, stateVersion: updated.version })
      this.emit('state', updated)
      return { ok: true, duplicate: false, ...updated }
    })
  }

  resetFull(actionId: string, confirmation: string, expectedVersion: number | null): Promise<ActionResponse> {
    return withLock(async () => {
      if (confirmation !== 'BORRAR TODO') return { ok: false, error: 'CONFIRMATION_REQUIRED' }
      const snap = read<DemoSnapshot>('snapshot', { state: createInitialState(), version: 1, updatedAt: '' })
      if (expectedVersion !== null && expectedVersion !== snap.version) return { ok: false, error: 'VERSION_CONFLICT', ...snap }
      const fresh = createInitialState()
      fresh.memoryEpoch = snap.state.memoryEpoch + 1
      fresh.settings = snap.state.settings
      const all = await memoriesStore.getAll()
      await memoriesStore.clear()
      await files.clear()
      const updated: DemoSnapshot = { state: fresh, version: snap.version + 1, updatedAt: new Date().toISOString() }
      write('snapshot', updated)
      this.pushEvent({ actionId, eventType: 'ADMIN_FULL_RESET', payload: { deletedMemories: all.length }, source: 'admin', stateVersion: updated.version })
      this.emit('state', updated)
      this.emit('memories')
      return { ok: true, ...updated, paths: [] }
    })
  }

  subscribe(h: RealtimeHandlers): () => void {
    const onMessage = (msg: { kind: string; payload?: unknown }) => {
      if (msg.kind === 'state') h.onState(msg.payload as DemoSnapshot)
      if (msg.kind === 'memories') h.onMemoriesChanged()
      if (msg.kind === 'event') h.onEvent(msg.payload as AdventureEvent)
    }
    const onChannel = (e: MessageEvent) => onMessage(e.data as { kind: string; payload?: unknown })
    this.channel?.addEventListener('message', onChannel)
    this.localListeners.add(onMessage)
    setTimeout(() => h.onStatus('connected'), 0)
    return () => {
      this.channel?.removeEventListener('message', onChannel)
      this.localListeners.delete(onMessage)
    }
  }

  async listMemories(): Promise<Memory[]> {
    return (await memoriesStore.getAll()).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
  }

  async listEvents(limit: number): Promise<AdventureEvent[]> {
    return read<AdventureEvent[]>('events', []).slice(0, limit)
  }

  async uploadFile(path: string, blob: Blob): Promise<void> {
    if (!navigator.onLine) throw new TypeError('Failed to fetch')
    if (await files.get(path)) return
    await files.put(path, blob)
  }

  async removeFiles(paths: string[]): Promise<void> {
    for (const p of paths) {
      await files.delete(p)
      const url = this.objectUrls.get(p)
      if (url) URL.revokeObjectURL(url)
      this.objectUrls.delete(p)
    }
  }

  async registerMemory(input: MemoryInput, memoryEpoch: number, source: ActionSource): Promise<MemoryResponse> {
    const existing = await memoriesStore.get(input.id)
    if (existing) return { ok: true, duplicate: true, memory: existing }
    const snap = read<DemoSnapshot>('snapshot', { state: createInitialState(), version: 1, updatedAt: '' })
    if (memoryEpoch !== snap.state.memoryEpoch) return { ok: false, error: 'STALE_EPOCH' }
    if (!(await files.get(input.storagePath))) return { ok: false, error: 'FILE_MISSING' }
    const memory: Memory = {
      ...input,
      chapterId: input.chapterId as Memory['chapterId'],
      activityId: input.activityId as Memory['activityId'],
      adventureId: this.adventureId,
      uploadedFrom: source,
      createdAt: new Date().toISOString(),
    }
    await memoriesStore.put(memory.id, memory)
    this.pushEvent({ actionId: memory.id, eventType: 'MEMORY_ADDED', payload: { memoryId: memory.id, chapterId: memory.chapterId }, source, stateVersion: null })
    this.emit('memories')
    return { ok: true, memory }
  }

  async updateMemoryDescription(id: string, description: string | null, source: ActionSource): Promise<MemoryResponse> {
    const m = await memoriesStore.get(id)
    if (!m) return { ok: false, error: 'NOT_FOUND' }
    const updated = { ...m, description: description?.trim() || null }
    await memoriesStore.put(id, updated)
    this.pushEvent({ actionId: crypto.randomUUID(), eventType: 'MEMORY_UPDATED', payload: { memoryId: id }, source, stateVersion: null })
    this.emit('memories')
    return { ok: true, memory: updated }
  }

  async deleteMemory(id: string, source: ActionSource) {
    const m = await memoriesStore.get(id)
    if (!m) return { ok: true, paths: [] }
    await memoriesStore.delete(id)
    this.pushEvent({ actionId: crypto.randomUUID(), eventType: 'MEMORY_DELETED', payload: { memoryId: id }, source, stateVersion: null })
    this.emit('memories')
    return { ok: true, paths: [m.storagePath, ...(m.thumbnailPath ? [m.thumbnailPath] : [])] }
  }

  async getUrls(paths: string[]) {
    const out: Record<string, { url: string; expiresAt: number }> = {}
    for (const p of paths) {
      let url = this.objectUrls.get(p)
      if (!url) {
        const blob = await files.get(p)
        if (!blob) continue
        url = URL.createObjectURL(blob)
        this.objectUrls.set(p, url)
      }
      out[p] = { url, expiresAt: Number.MAX_SAFE_INTEGER }
    }
    return out
  }

  async listOrphans(): Promise<string[]> {
    return []
  }
}
