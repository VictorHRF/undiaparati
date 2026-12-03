import { createClient, type RealtimeChannel, type SupabaseClient } from '@supabase/supabase-js'
import type { ActionSource, AdventureEvent, AdventureSnapshot } from '../types/adventure'
import type { Memory } from '../types/memory'
import { parseAdventureState } from '../domain/stateSchema'
import {
  BackendError,
  mapEventRow,
  mapMemoryRow,
  type ActionRequest,
  type ActionResponse,
  type AdventureBackend,
  type MemoryInput,
  type MemoryResponse,
  type RealtimeHandlers,
} from './backend'

export const BUCKET = 'birthday-memories'
const SIGNED_URL_SECONDS = 7 * 24 * 3600

function isNetworkError(err: unknown): boolean {
  const msg = String((err as { message?: string })?.message ?? err)
  return /fetch|network|Load failed|ECONN|timeout|Failed to/i.test(msg)
}

function toBackendError(err: unknown, fallback: string): BackendError {
  if (err instanceof BackendError) return err
  const e = err as { message?: string; code?: string; status?: number; statusCode?: string }
  if (isNetworkError(err)) return new BackendError('NETWORK', 'Sin conexión con el servidor.', e?.message)
  const status = Number(e?.status ?? e?.statusCode)
  if (status === 413) return new BackendError('TOO_LARGE', 'El archivo es demasiado grande.', e?.message)
  if (status === 401 || status === 403) return new BackendError('PERMISSION', 'Permiso denegado por Supabase (revisa RLS/políticas).', e?.message)
  if (/quota|exceeded|insufficient/i.test(e?.message ?? '')) return new BackendError('QUOTA', 'Se agotó el almacenamiento disponible.', e?.message)
  return new BackendError('INVALID_RESPONSE', fallback, e?.message ?? String(err))
}

export class SupabaseBackend implements AdventureBackend {
  readonly mode = 'supabase' as const
  readonly adventureId: string
  private client: SupabaseClient

  constructor(url: string, key: string, adventureId: string) {
    this.adventureId = adventureId
    this.client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
      realtime: { params: { eventsPerSecond: 10 } },
    })
  }

  private async rpc<T>(fn: string, args: Record<string, unknown>): Promise<T> {
    let result
    try {
      result = await this.client.rpc(fn, args)
    } catch (err) {
      throw toBackendError(err, `Error al llamar ${fn}`)
    }
    if (result.error) throw toBackendError(result.error, `Error al llamar ${fn}`)
    if (result.data === null || typeof result.data !== 'object') {
      throw new BackendError('INVALID_RESPONSE', 'Respuesta inválida del servidor.', fn)
    }
    return result.data as T
  }

  async fetchSnapshot(): Promise<AdventureSnapshot> {
    let adv, st
    try {
      ;[adv, st] = await Promise.all([
        this.client.from('adventures').select('*').eq('id', this.adventureId).maybeSingle(),
        this.client.from('adventure_state').select('*').eq('adventure_id', this.adventureId).maybeSingle(),
      ])
    } catch (err) {
      throw toBackendError(err, 'No se pudo consultar la aventura.')
    }
    if (adv.error) throw toBackendError(adv.error, 'No se pudo consultar la aventura.')
    if (st.error) throw toBackendError(st.error, 'No se pudo consultar el estado.')
    if (!adv.data || !st.data) throw new BackendError('NOT_FOUND', 'La aventura configurada no existe en Supabase.')
    const state = parseAdventureState(st.data.state)
    if (!state) throw new BackendError('INVALID_RESPONSE', 'El estado guardado no tiene un formato válido.')
    return {
      adventure: {
        id: adv.data.id,
        title: adv.data.title,
        recipient: adv.data.recipient,
        eventDate: adv.data.event_date,
        isTest: adv.data.is_test,
        createdAt: adv.data.created_at,
        updatedAt: adv.data.updated_at,
      },
      state,
      version: st.data.version,
      updatedAt: st.data.updated_at,
    }
  }

  applyAction(req: ActionRequest): Promise<ActionResponse> {
    return this.rpc<ActionResponse>('apply_action', {
      p_adventure_id: this.adventureId,
      p_action_id: req.actionId,
      p_type: req.type,
      p_payload: req.payload,
      p_expected_version: req.expectedVersion,
      p_source: req.source,
    })
  }

  resetFull(actionId: string, confirmation: string, expectedVersion: number | null): Promise<ActionResponse> {
    return this.rpc<ActionResponse>('reset_adventure_full', {
      p_adventure_id: this.adventureId,
      p_action_id: actionId,
      p_confirmation: confirmation,
      p_expected_version: expectedVersion,
    })
  }

  subscribe(h: RealtimeHandlers): () => void {
    const filter = `adventure_id=eq.${this.adventureId}`
    const channel: RealtimeChannel = this.client
      .channel(`udpt-${this.adventureId}-${Math.random().toString(36).slice(2, 8)}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'adventure_state', filter }, (payload) => {
        const row = payload.new as { state?: unknown; version?: number; updated_at?: string }
        if (row && typeof row.version === 'number') h.onState({ state: row.state, version: row.version, updatedAt: row.updated_at ?? '' })
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'memories', filter }, () => h.onMemoriesChanged())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'adventure_events', filter }, (payload) => {
        const ev = mapEventRow(payload.new as Record<string, unknown>)
        h.onEvent(ev)
        if (ev.eventType.startsWith('MEMORY_') || ev.eventType === 'ADMIN_FULL_RESET') h.onMemoriesChanged()
      })
    h.onStatus('connecting')
    channel.subscribe((status) => {
      if (status === 'SUBSCRIBED') h.onStatus('connected')
      else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') h.onStatus('error')
      else if (status === 'CLOSED') h.onStatus('connecting')
    })
    return () => {
      void this.client.removeChannel(channel)
    }
  }

  async listMemories(): Promise<Memory[]> {
    const { data, error } = await this.client
      .from('memories')
      .select('*')
      .eq('adventure_id', this.adventureId)
      .order('created_at', { ascending: true })
      .then((r) => r, (err) => ({ data: null, error: err }))
    if (error) throw toBackendError(error, 'No se pudieron cargar los recuerdos.')
    return (data ?? []).map(mapMemoryRow)
  }

  async listEvents(limit: number): Promise<AdventureEvent[]> {
    const { data, error } = await this.client
      .from('adventure_events')
      .select('*')
      .eq('adventure_id', this.adventureId)
      .order('created_at', { ascending: false })
      .limit(limit)
      .then((r) => r, (err) => ({ data: null, error: err }))
    if (error) throw toBackendError(error, 'No se pudo cargar el historial.')
    return (data ?? []).map(mapEventRow)
  }

  async uploadFile(path: string, blob: Blob): Promise<void> {
    let res
    try {
      res = await this.client.storage.from(BUCKET).upload(path, blob, {
        contentType: 'image/jpeg',
        cacheControl: '31536000',
        upsert: false,
      })
    } catch (err) {
      throw toBackendError(err, 'No se pudo subir la foto.')
    }
    if (res.error) {
      const e = res.error as { message?: string; statusCode?: string; status?: number; code?: string }
      // Ya existe (reintento de una subida previa): se considera éxito → idempotente.
      if (e.statusCode === '409' || e.status === 409 || e.code === 'Duplicate' || e.code === 'ResourceAlreadyExists' || /exists|duplicate/i.test(e.message ?? '')) {
        return
      }
      throw toBackendError(res.error, 'No se pudo subir la foto.')
    }
  }

  async removeFiles(paths: string[]): Promise<void> {
    if (!paths.length) return
    const { error } = await this.client.storage.from(BUCKET).remove(paths).then((r) => r, (err) => ({ error: err }))
    if (error) throw toBackendError(error, 'No se pudieron borrar los archivos.')
  }

  registerMemory(input: MemoryInput, memoryEpoch: number, source: ActionSource): Promise<MemoryResponse> {
    return this.rpc<MemoryResponse & { memory?: Record<string, unknown> }>('register_memory', {
      p_adventure_id: this.adventureId,
      p_memory: input,
      p_memory_epoch: memoryEpoch,
      p_source: source,
    }).then((r) => ({ ...r, memory: r.memory ? mapMemoryRow(r.memory as unknown as Record<string, unknown>) : undefined }))
  }

  updateMemoryDescription(id: string, description: string | null, source: ActionSource): Promise<MemoryResponse> {
    return this.rpc<MemoryResponse & { memory?: Record<string, unknown> }>('update_memory_description', {
      p_adventure_id: this.adventureId,
      p_memory_id: id,
      p_description: description,
      p_source: source,
    }).then((r) => ({ ...r, memory: r.memory ? mapMemoryRow(r.memory as unknown as Record<string, unknown>) : undefined }))
  }

  deleteMemory(id: string, source: ActionSource) {
    return this.rpc<{ ok: boolean; paths: string[]; error?: string }>('delete_memory', {
      p_adventure_id: this.adventureId,
      p_memory_id: id,
      p_source: source,
    })
  }

  async getUrls(paths: string[]) {
    const out: Record<string, { url: string; expiresAt: number }> = {}
    if (!paths.length) return out
    for (let i = 0; i < paths.length; i += 100) {
      const chunk = paths.slice(i, i + 100)
      const { data, error } = await this.client.storage
        .from(BUCKET)
        .createSignedUrls(chunk, SIGNED_URL_SECONDS)
        .then((r) => r, (err) => ({ data: null, error: err }))
      if (error) throw toBackendError(error, 'No se pudieron obtener las fotos.')
      const expiresAt = Date.now() + (SIGNED_URL_SECONDS - 3600) * 1000
      for (const item of data ?? []) {
        if (item.signedUrl && item.path) out[item.path] = { url: item.signedUrl, expiresAt }
      }
    }
    return out
  }

  async listOrphans(): Promise<string[]> {
    const data = await this.rpc<string[]>('list_orphan_storage_paths', { p_adventure_id: this.adventureId })
    return Array.isArray(data) ? data : []
  }
}
