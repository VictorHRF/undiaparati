import type {
  ActionSource,
  AdventureEvent,
  AdventureSnapshot,
  AdventureState,
  ServerErrorCode,
} from '../types/adventure'
import type { Memory } from '../types/memory'

export interface ActionRequest {
  actionId: string
  type: string
  payload: Record<string, unknown>
  expectedVersion: number | null
  source: ActionSource
}

export interface ActionResponse {
  ok: boolean
  duplicate?: boolean
  error?: ServerErrorCode
  message?: string
  state?: AdventureState
  version?: number
  updatedAt?: string
  paths?: string[]
}

export interface StateUpdate {
  state: unknown
  version: number
  updatedAt: string
}

export type RealtimeStatus = 'connecting' | 'connected' | 'error'

export interface RealtimeHandlers {
  onState(update: StateUpdate): void
  onMemoriesChanged(): void
  onEvent(event: AdventureEvent): void
  onStatus(status: RealtimeStatus): void
}

export interface MemoryInput {
  id: string
  chapterId: string
  activityId: string | null
  storagePath: string
  thumbnailPath: string | null
  originalFilename: string | null
  mimeType: string
  fileSize: number
  width: number | null
  height: number | null
  description: string | null
  capturedAt: string | null
}

export interface MemoryResponse {
  ok: boolean
  duplicate?: boolean
  error?: ServerErrorCode
  message?: string
  memory?: Memory
}

/** Error de comunicación (red caída, servidor no disponible, respuesta inválida). */
export class BackendError extends Error {
  readonly code: 'NETWORK' | 'STORAGE' | 'QUOTA' | 'TOO_LARGE' | 'INVALID_RESPONSE' | 'NOT_FOUND' | 'PERMISSION'
  readonly detail?: string
  constructor(code: BackendError['code'], message: string, detail?: string) {
    super(message)
    this.name = 'BackendError'
    this.code = code
    this.detail = detail
  }
}

/** Contrato común para Supabase y el modo demostración local. */
export interface AdventureBackend {
  readonly mode: 'supabase' | 'demo'
  readonly adventureId: string
  fetchSnapshot(): Promise<AdventureSnapshot>
  applyAction(req: ActionRequest): Promise<ActionResponse>
  resetFull(actionId: string, confirmation: string, expectedVersion: number | null): Promise<ActionResponse>
  subscribe(handlers: RealtimeHandlers): () => void
  listMemories(): Promise<Memory[]>
  listEvents(limit: number): Promise<AdventureEvent[]>
  uploadFile(path: string, blob: Blob): Promise<void>
  removeFiles(paths: string[]): Promise<void>
  registerMemory(input: MemoryInput, memoryEpoch: number, source: ActionSource): Promise<MemoryResponse>
  updateMemoryDescription(id: string, description: string | null, source: ActionSource): Promise<MemoryResponse>
  deleteMemory(id: string, source: ActionSource): Promise<{ ok: boolean; paths: string[]; error?: string }>
  /** URLs de lectura (firmadas o locales). Devuelve un mapa ruta → URL y su expiración. */
  getUrls(paths: string[]): Promise<Record<string, { url: string; expiresAt: number }>>
  listOrphans(): Promise<string[]>
}

export function mapMemoryRow(row: Record<string, unknown>): Memory {
  return {
    id: String(row.id),
    adventureId: String(row.adventure_id),
    chapterId: row.chapter_id as Memory['chapterId'],
    activityId: (row.activity_id as Memory['activityId']) ?? null,
    storagePath: String(row.storage_path),
    thumbnailPath: (row.thumbnail_path as string | null) ?? null,
    originalFilename: (row.original_filename as string | null) ?? null,
    mimeType: String(row.mime_type),
    fileSize: Number(row.file_size),
    width: (row.width as number | null) ?? null,
    height: (row.height as number | null) ?? null,
    description: (row.description as string | null) ?? null,
    uploadedFrom: row.uploaded_from as Memory['uploadedFrom'],
    capturedAt: (row.captured_at as string | null) ?? null,
    createdAt: String(row.created_at),
  }
}

export function mapEventRow(row: Record<string, unknown>): AdventureEvent {
  return {
    id: String(row.id),
    adventureId: String(row.adventure_id),
    actionId: String(row.action_id),
    eventType: String(row.event_type),
    payload: (row.payload as Record<string, unknown>) ?? {},
    source: row.source as AdventureEvent['source'],
    stateVersion: (row.state_version as number | null) ?? null,
    createdAt: String(row.created_at),
  }
}
