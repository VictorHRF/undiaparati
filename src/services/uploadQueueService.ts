/**
 * Cola de subida de fotografías.
 * Toda foto procesada se guarda primero en IndexedDB (Blob + metadatos) y
 * después se sube: archivo → miniatura → registro de metadatos (RPC).
 * - Idempotente: el UUID se genera una sola vez; el archivo existente cuenta
 *   como subido y register_memory ignora duplicados.
 * - Sin conexión: queda pendiente y se reintenta al volver la conexión, al
 *   regresar a la pestaña y periódicamente mientras la app está abierta
 *   (no depende de Background Sync).
 * - Reinicio completo: el epoch cambia y el servidor rechaza pendientes antiguas.
 */
import type { ActionSource, ActivityId } from '../types/adventure'
import type { MemoryChapterId, PendingUpload } from '../types/memory'
import { createStore, type KeyValueStore } from '../lib/indexedDb'
import { BackendError, type AdventureBackend } from './backend'
import { ImageError, processImage, type ProcessedImage } from './imageService'
import { memoryPaths } from './memoryPaths'

export interface PendingUploadView {
  id: string
  chapterId: MemoryChapterId
  activityId: ActivityId | null
  status: PendingUpload['status']
  lastError: string | null
  previewUrl: string
  createdAt: string
  persisted: boolean
}

export interface EnqueueTarget {
  chapterId: MemoryChapterId
  activityId: ActivityId | null
  description?: string | null
}

export interface EnqueueResult {
  added: number
  errors: string[]
}

type Processor = (file: File) => Promise<ProcessedImage>

export class UploadQueue {
  private items = new Map<string, PendingUpload & { persisted: boolean }>()
  private previews = new Map<string, string>()
  private running = false
  private rerun = false
  private timer: ReturnType<typeof setInterval> | null = null
  private disposed = false
  private store: KeyValueStore<PendingUpload>
  private readonly backend: AdventureBackend
  private readonly opts: {
    source: ActionSource
    getEpoch: () => number
    onChange: (items: PendingUploadView[]) => void
    onUploaded: () => void
    processor?: Processor
    dbName?: string
  }

  constructor(backend: AdventureBackend, opts: UploadQueue['opts']) {
    this.backend = backend
    this.opts = opts
    this.store = createStore<PendingUpload>(opts.dbName ?? 'udpt-uploads', 'pending')
  }

  async init() {
    try {
      const all = await this.store.getAll()
      for (const item of all) {
        if (item.adventureId !== this.backend.adventureId) continue
        this.items.set(item.id, { ...item, status: 'pending', persisted: true })
      }
    } catch {
      /* IndexedDB no disponible: la cola funciona solo en memoria */
    }
    this.notify()
    const kick = () => void this.process()
    window.addEventListener('online', kick)
    document.addEventListener('visibilitychange', kick)
    this.timer = setInterval(() => {
      if (this.items.size && document.visibilityState === 'visible') void this.process()
    }, 20_000)
    this.cleanup = () => {
      window.removeEventListener('online', kick)
      document.removeEventListener('visibilitychange', kick)
      if (this.timer) clearInterval(this.timer)
    }
    void this.process()
  }

  private cleanup: () => void = () => {}

  dispose() {
    this.disposed = true
    this.cleanup()
    for (const url of this.previews.values()) URL.revokeObjectURL(url)
    this.previews.clear()
  }

  get size() {
    return this.items.size
  }

  views(): PendingUploadView[] {
    return [...this.items.values()]
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
      .map((i) => {
        let url = this.previews.get(i.id)
        if (!url) {
          url = URL.createObjectURL(i.thumbBlob)
          this.previews.set(i.id, url)
        }
        return {
          id: i.id,
          chapterId: i.chapterId,
          activityId: i.activityId,
          status: i.status,
          lastError: i.lastError,
          previewUrl: url,
          createdAt: i.createdAt,
          persisted: i.persisted,
        }
      })
  }

  private notify() {
    if (!this.disposed) this.opts.onChange(this.views())
  }

  async enqueue(files: File[], target: EnqueueTarget): Promise<EnqueueResult> {
    const errors: string[] = []
    let added = 0
    const processor = this.opts.processor ?? processImage
    for (const file of files) {
      let processed: ProcessedImage
      try {
        processed = await processor(file)
      } catch (e) {
        errors.push(e instanceof ImageError ? e.message : `No pudimos procesar «${file.name}».`)
        continue
      }
      const id = crypto.randomUUID()
      const paths = memoryPaths(this.backend.adventureId, target.chapterId, target.activityId, id)
      const item: PendingUpload = {
        id,
        adventureId: this.backend.adventureId,
        memoryEpoch: this.opts.getEpoch(),
        chapterId: target.chapterId,
        activityId: target.activityId,
        folder: paths.folder,
        storagePath: paths.storagePath,
        thumbnailPath: paths.thumbnailPath,
        blob: processed.blob,
        thumbBlob: processed.thumbBlob,
        originalFilename: file.name?.slice(0, 255) || null,
        mimeType: 'image/jpeg',
        width: processed.width,
        height: processed.height,
        description: target.description?.trim() || null,
        uploadedFrom: this.opts.source,
        capturedAt: processed.capturedAt,
        createdAt: new Date().toISOString(),
        fileUploaded: false,
        thumbUploaded: false,
        status: 'pending',
        attempts: 0,
        lastError: null,
      }
      let persisted = true
      try {
        await this.store.put(id, item)
      } catch {
        persisted = false
        errors.push('No hay espacio en el teléfono para guardar la foto mientras se sube; no cierres la app hasta que termine.')
      }
      this.items.set(id, { ...item, persisted })
      added++
      this.notify()
    }
    void this.process()
    return { added, errors }
  }

  retryAll() {
    for (const item of this.items.values()) if (item.status === 'error') item.status = 'pending'
    this.notify()
    return this.process()
  }

  /** Descarta una foto pendiente y limpia lo que ya se hubiera subido. */
  async discard(id: string) {
    const item = this.items.get(id)
    if (!item) return
    this.items.delete(id)
    await this.store.delete(id).catch(() => {})
    const url = this.previews.get(id)
    if (url) URL.revokeObjectURL(url)
    this.previews.delete(id)
    this.notify()
    const uploaded = [item.fileUploaded && item.storagePath, item.thumbUploaded && item.thumbnailPath].filter(Boolean) as string[]
    if (uploaded.length) await this.backend.removeFiles(uploaded).catch(() => {})
  }

  /** Elimina todas las pendientes (tras un reinicio completo). */
  async clearAll() {
    for (const id of [...this.items.keys()]) await this.discard(id)
  }

  async process(): Promise<void> {
    if (this.running) {
      this.rerun = true
      return
    }
    this.running = true
    try {
      do {
        this.rerun = false
        for (const item of [...this.items.values()]) {
          if (this.disposed) return
          if (typeof navigator !== 'undefined' && navigator.onLine === false) return
          if (item.status === 'error' && item.attempts >= 8) continue
          await this.uploadOne(item)
        }
      } while (this.rerun)
    } finally {
      this.running = false
    }
  }

  private async save(item: PendingUpload & { persisted: boolean }) {
    if (!item.persisted) return
    const { persisted: _p, ...rest } = item
    await this.store.put(item.id, rest).catch(() => {})
  }

  private async uploadOne(item: PendingUpload & { persisted: boolean }) {
    item.status = 'uploading'
    item.lastError = null
    this.notify()
    try {
      if (!item.fileUploaded) {
        await this.backend.uploadFile(item.storagePath, item.blob)
        item.fileUploaded = true
        await this.save(item)
      }
      if (!item.thumbUploaded) {
        try {
          await this.backend.uploadFile(item.thumbnailPath, item.thumbBlob)
          item.thumbUploaded = true
          await this.save(item)
        } catch (e) {
          if (e instanceof BackendError && e.code === 'NETWORK') throw e
          // La miniatura es opcional: se registra sin ella.
        }
      }
      const res = await this.backend.registerMemory(
        {
          id: item.id,
          chapterId: item.chapterId,
          activityId: item.activityId,
          storagePath: item.storagePath,
          thumbnailPath: item.thumbUploaded ? item.thumbnailPath : null,
          originalFilename: item.originalFilename,
          mimeType: item.mimeType,
          fileSize: item.blob.size,
          width: item.width,
          height: item.height,
          description: item.description,
          capturedAt: item.capturedAt,
        },
        item.memoryEpoch,
        item.uploadedFrom,
      )
      if (res.ok) {
        await this.finish(item.id)
        this.opts.onUploaded()
        return
      }
      if (res.error === 'STALE_EPOCH') {
        // El álbum se reinició por completo: esta foto no debe restaurarse.
        await this.discard(item.id)
        return
      }
      if (res.error === 'FILE_MISSING') {
        item.fileUploaded = false
        item.thumbUploaded = false
      }
      throw new Error(res.message || res.error || 'No se pudo registrar la foto.')
    } catch (e) {
      item.attempts += 1
      item.status = 'error'
      item.lastError =
        e instanceof BackendError
          ? e.code === 'NETWORK'
            ? 'Sin conexión: se subirá automáticamente.'
            : e.code === 'QUOTA'
              ? 'El almacenamiento de Supabase está lleno.'
              : e.message
          : (e as Error).message
      if (e instanceof BackendError && e.code === 'NETWORK') item.status = 'pending'
      await this.save(item)
      this.notify()
    }
  }

  private async finish(id: string) {
    this.items.delete(id)
    await this.store.delete(id).catch(() => {})
    const url = this.previews.get(id)
    if (url) URL.revokeObjectURL(url)
    this.previews.delete(id)
    this.notify()
  }
}
