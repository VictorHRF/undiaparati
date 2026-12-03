import { describe, expect, it, vi } from 'vitest'
import { UploadQueue } from './uploadQueueService'
import { BackendError, type AdventureBackend, type MemoryInput } from './backend'
import { ImageError } from './imageService'

const ADV = '11111111-1111-4111-8111-111111111111'

function fakeBackend(overrides: Partial<AdventureBackend> = {}) {
  const uploaded = new Map<string, number>()
  const registered = new Map<string, MemoryInput>()
  const backend = {
    mode: 'demo',
    adventureId: ADV,
    uploadFile: vi.fn(async (path: string, blob: Blob) => {
      uploaded.set(path, (uploaded.get(path) ?? 0) + 1)
      void blob
    }),
    removeFiles: vi.fn(async () => {}),
    registerMemory: vi.fn(async (input: MemoryInput) => {
      const duplicate = registered.has(input.id)
      registered.set(input.id, input)
      return { ok: true, duplicate }
    }),
    ...overrides,
  } as unknown as AdventureBackend
  return { backend, uploaded, registered }
}

const processor = async () => ({
  blob: new Blob(['x'.repeat(100)], { type: 'image/jpeg' }),
  thumbBlob: new Blob(['t'], { type: 'image/jpeg' }),
  width: 1920,
  height: 1080,
  capturedAt: null,
})

function makeQueue(backend: AdventureBackend, extra: Partial<ConstructorParameters<typeof UploadQueue>[1]> = {}) {
  const onUploaded = vi.fn()
  const changes: number[] = []
  const q = new UploadQueue(backend, {
    source: 'participant',
    getEpoch: () => 0,
    onChange: (items) => changes.push(items.length),
    onUploaded,
    processor,
    dbName: `test-${crypto.randomUUID()}`,
    ...extra,
  })
  return { q, onUploaded, changes }
}

const file = (name = 'foto.jpg') => new File(['raw'], name, { type: 'image/jpeg' })

describe('UploadQueue', () => {
  it('sube archivo, miniatura y registra metadatos con rutas válidas', async () => {
    const { backend, uploaded, registered } = fakeBackend()
    const { q, onUploaded } = makeQueue(backend)
    const res = await q.enqueue([file()], { chapterId: 'breakfast', activityId: 'breakfast' })
    expect(res).toEqual({ added: 1, errors: [] })
    await vi.waitFor(() => expect(onUploaded).toHaveBeenCalled())
    const [mem] = [...registered.values()]
    expect(mem.storagePath).toMatch(new RegExp(`^${ADV}/breakfast/[0-9a-f-]{36}\\.jpg$`))
    expect(mem.thumbnailPath).toMatch(/-thumb\.jpg$/)
    expect(uploaded.size).toBe(2)
    expect(q.size).toBe(0)
    q.dispose()
  })

  it('sin red deja la foto pendiente y reintenta reutilizando el mismo UUID', async () => {
    let online = false
    const { backend, registered } = fakeBackend({
      uploadFile: vi.fn(async () => {
        if (!online) throw new BackendError('NETWORK', 'offline')
      }),
    })
    const { q } = makeQueue(backend)
    await q.enqueue([file()], { chapterId: 'general', activityId: null })
    await vi.waitFor(() => expect(q.views()[0]?.status).toBe('pending'))
    const id = q.views()[0].id
    online = true
    await q.process()
    await vi.waitFor(() => expect(registered.has(id)).toBe(true))
    expect(q.size).toBe(0)
    q.dispose()
  })

  it('FILE_MISSING vuelve a subir el archivo; STALE_EPOCH descarta la pendiente', async () => {
    let call = 0
    const { backend, uploaded } = fakeBackend({
      registerMemory: vi.fn(async () => {
        call++
        return call === 1 ? { ok: false, error: 'FILE_MISSING' as const } : { ok: true }
      }),
    })
    const { q } = makeQueue(backend)
    await q.enqueue([file()], { chapterId: 'general', activityId: null })
    await vi.waitFor(() => expect(q.views()[0]?.status).toBe('error'))
    await q.retryAll()
    await vi.waitFor(() => expect(q.size).toBe(0))
    expect([...uploaded.values()].every((n) => n === 2)).toBe(true)
    q.dispose()

    const stale = fakeBackend({ registerMemory: vi.fn(async () => ({ ok: false, error: 'STALE_EPOCH' as const })) })
    const { q: q2 } = makeQueue(stale.backend)
    await q2.enqueue([file()], { chapterId: 'general', activityId: null })
    await vi.waitFor(() => expect(q2.size).toBe(0))
    expect(stale.backend.removeFiles).toHaveBeenCalled()
    q2.dispose()
  })

  it('reporta errores de procesamiento sin agregar la foto', async () => {
    const { backend } = fakeBackend()
    const { q } = makeQueue(backend, {
      processor: async () => {
        throw new ImageError('HEIC_UNSUPPORTED', 'Formato HEIC no compatible en este navegador.')
      },
    })
    const res = await q.enqueue([file('a.heic')], { chapterId: 'general', activityId: null })
    expect(res.added).toBe(0)
    expect(res.errors[0]).toContain('HEIC')
    q.dispose()
  })

  it('una miniatura fallida (no de red) no bloquea el registro', async () => {
    const { backend, registered } = fakeBackend({
      uploadFile: vi.fn(async (path: string) => {
        if (path.includes('thumb')) throw new BackendError('STORAGE', 'falló miniatura')
      }),
    })
    const { q, onUploaded } = makeQueue(backend)
    await q.enqueue([file()], { chapterId: 'general', activityId: null })
    await vi.waitFor(() => expect(onUploaded).toHaveBeenCalled())
    expect([...registered.values()][0].thumbnailPath).toBeNull()
    q.dispose()
  })
})
