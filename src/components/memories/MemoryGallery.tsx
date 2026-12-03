import { useEffect, useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Download, Loader2, Pencil, Trash2, X } from 'lucide-react'
import type { Memory } from '../../types/memory'
import { useAdventure } from '../../hooks/useAdventure'
import { chapters, chapterById } from '../../config/chapters'
import { homeActivities } from '../../config/activities'
import { downloadMemory } from '../../services/exportService'
import { Button } from '../common/Button'
import { ConfirmationDialog } from '../common/ConfirmationDialog'
import { toast } from '../common/Toaster'
import { Illustration } from '../illustrations/Illustration'
import { HOME_ACTIVITY_IDS } from '../../types/adventure'

const fmt = new Intl.DateTimeFormat('es-MX', { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' })

export function memoryTitle(m: Memory): string {
  if (m.activityId && (HOME_ACTIVITY_IDS as readonly string[]).includes(m.activityId)) {
    return homeActivities[m.activityId as keyof typeof homeActivities].name
  }
  return m.chapterId === 'general' ? 'Momentos del día' : chapterById[m.chapterId].title
}

export function MemoryCard({ memory, index, url, onOpen }: { memory: Memory; index: number; url?: string; onOpen: () => void }) {
  const rotate = [-2.2, 1.6, -1, 2.4, -1.8, 1][index % 6]
  return (
    <motion.button
      type="button"
      layout
      initial={{ opacity: 0, scale: 0.9, rotate: 0 }}
      animate={{ opacity: 1, scale: 1, rotate }}
      transition={{ duration: 0.35, delay: Math.min(index, 8) * 0.04 }}
      whileTap={{ scale: 0.97 }}
      onClick={onOpen}
      className="block w-full bg-paper p-2 pb-3 text-left shadow-card"
      style={{ borderRadius: 6 }}
      aria-label={`Ver foto: ${memory.description ?? memoryTitle(memory)}`}
    >
      <div className="aspect-[4/5] w-full overflow-hidden bg-blush-soft" style={{ borderRadius: 3 }}>
        {url ? (
          <img src={url} alt={memory.description ?? memoryTitle(memory)} loading="lazy" decoding="async" className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-5 w-5 animate-spin text-rose" aria-label="Cargando foto" />
          </div>
        )}
      </div>
      <p className="mt-2 line-clamp-2 font-serif text-sm italic text-plum">{memory.description ?? memoryTitle(memory)}</p>
    </motion.button>
  )
}

export function PhotoViewer({ memory, index, onClose, admin }: { memory: Memory; index: number; onClose: () => void; admin?: boolean }) {
  const { urls, store } = useAdventure()
  const [editing, setEditing] = useState(false)
  const [text, setText] = useState(memory.description ?? '')
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const full = urls[memory.storagePath]
  const preview = urls[memory.thumbnailPath ?? memory.storagePath]
  useEffect(() => {
    if (!full) void store.ensureUrls([memory.storagePath])
  }, [full, memory.storagePath, store])

  async function save() {
    setBusy('save')
    const res = await store.updateDescription(memory.id, text.slice(0, 500))
    setBusy(null)
    if (res.ok) {
      setEditing(false)
      toast('Descripción guardada', 'success')
    } else toast(res.message ?? 'No se pudo guardar', 'error')
  }

  async function download() {
    setBusy('download')
    try {
      const u = (await store.ensureUrls([memory.storagePath]))[memory.storagePath]
      await downloadMemory(memory, u, index)
    } catch {
      toast('No se pudo descargar. Mantén presionada la foto para guardarla.', 'error')
    } finally {
      setBusy(null)
    }
  }

  async function remove() {
    setBusy('delete')
    const res = await store.deleteMemory(memory.id)
    setBusy(null)
    setConfirmDelete(false)
    if (res.ok) {
      toast('Foto eliminada', 'success')
      onClose()
    } else toast(res.message ?? 'No se pudo eliminar', 'error')
  }

  return (
    <motion.div
      className="fixed inset-0 z-50 flex flex-col bg-plum/95 pt-safe"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      role="dialog"
      aria-modal="true"
      aria-label="Foto ampliada"
    >
      <div className="flex items-center justify-between p-3 text-paper">
        <p className="font-serif text-lg">{memoryTitle(memory)}</p>
        <button type="button" onClick={onClose} className="rounded-full p-2 hover:bg-paper/10" aria-label="Cerrar">
          <X className="h-6 w-6" aria-hidden />
        </button>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center px-3">
        {full || preview ? (
          <img src={full ?? preview} alt={memory.description ?? memoryTitle(memory)} className="max-h-full max-w-full rounded-lg object-contain" />
        ) : (
          <Loader2 className="h-8 w-8 animate-spin text-paper" aria-label="Cargando" />
        )}
      </div>
      <div className="space-y-3 bg-paper p-4 pb-safe">
        {editing ? (
          <div className="space-y-2">
            <label className="text-sm font-medium text-plum" htmlFor="memory-desc">
              Descripción
            </label>
            <textarea
              id="memory-desc"
              value={text}
              maxLength={500}
              onChange={(e) => setText(e.target.value)}
              className="w-full rounded-xl border border-blush bg-cream p-3 text-plum"
              rows={2}
            />
            <div className="flex gap-2">
              <Button size="sm" loading={busy === 'save'} onClick={() => void save()}>
                Guardar
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>
                Cancelar
              </Button>
            </div>
          </div>
        ) : (
          <p className="font-serif italic text-plum">{memory.description || <span className="text-plum-soft">Sin descripción</span>}</p>
        )}
        <p className="text-xs text-plum-soft">
          {memory.capturedAt ? `Tomada ${fmt.format(new Date(memory.capturedAt))} · ` : ''}Agregada {fmt.format(new Date(memory.createdAt))}
          {admin && ` · desde ${memory.uploadedFrom === 'admin' ? 'admin' : 'cumpleañera'}`}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" icon={<Download className="h-4 w-4" aria-hidden />} loading={busy === 'download'} onClick={() => void download()}>
            Descargar
          </Button>
          {!editing && (
            <Button size="sm" variant="ghost" icon={<Pencil className="h-4 w-4" aria-hidden />} onClick={() => setEditing(true)}>
              Descripción
            </Button>
          )}
          {admin && (
            <Button size="sm" variant="ghost" className="text-[#8a3a33]" icon={<Trash2 className="h-4 w-4" aria-hidden />} onClick={() => setConfirmDelete(true)}>
              Eliminar
            </Button>
          )}
        </div>
      </div>
      <ConfirmationDialog
        open={confirmDelete}
        title="¿Eliminar esta foto?"
        tone="danger"
        confirmLabel="Eliminar definitivamente"
        loading={busy === 'delete'}
        onConfirm={() => void remove()}
        onCancel={() => setConfirmDelete(false)}
      >
        Se borrará del álbum compartido en ambos teléfonos. No se puede deshacer.
      </ConfirmationDialog>
    </motion.div>
  )
}

/** Galería Polaroid agrupada por capítulo en orden cronológico. */
export function MemoryGallery({ memories, admin, emptyText }: { memories: Memory[]; admin?: boolean; emptyText?: string }) {
  const { urls } = useAdventure()
  const [open, setOpen] = useState<{ memory: Memory; index: number } | null>(null)
  const groups = useMemo(() => {
    const order = [...chapters.map((c) => c.id as string), 'general']
    const sorted = [...memories].sort((a, b) => (a.capturedAt ?? a.createdAt).localeCompare(b.capturedAt ?? b.createdAt))
    const byChapter = new Map<string, Memory[]>()
    for (const m of sorted) byChapter.set(m.chapterId, [...(byChapter.get(m.chapterId) ?? []), m])
    return order.filter((c) => byChapter.has(c)).map((c) => ({ chapterId: c, items: byChapter.get(c)! }))
  }, [memories])

  if (!memories.length) {
    return (
      <div className="card flex flex-col items-center gap-3 p-8 text-center">
        <Illustration name="envelope" className="h-24 w-24" />
        <p className="font-serif text-lg text-plum">{emptyText ?? 'Todavía no hay recuerdos aquí.'}</p>
      </div>
    )
  }

  let counter = 0
  return (
    <div className="space-y-8">
      {groups.map((g) => (
        <section key={g.chapterId} aria-label={g.chapterId === 'general' ? 'Momentos del día' : chapterById[g.chapterId as keyof typeof chapterById].title}>
          <h3 className="mb-3 flex items-baseline gap-2 text-xl text-plum">
            {g.chapterId !== 'general' && (
              <span className="font-sans text-xs font-semibold uppercase tracking-widest text-rose">Cap. {chapterById[g.chapterId as keyof typeof chapterById].number}</span>
            )}
            {g.chapterId === 'general' ? 'Momentos del día' : chapterById[g.chapterId as keyof typeof chapterById].title}
          </h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-5 sm:grid-cols-3">
            {g.items.map((m) => {
              const i = counter++
              return <MemoryCard key={m.id} memory={m} index={i} url={urls[m.thumbnailPath ?? m.storagePath]} onOpen={() => setOpen({ memory: m, index: i })} />
            })}
          </div>
        </section>
      ))}
      <AnimatePresence>{open && <PhotoViewer memory={open.memory} index={open.index} admin={admin} onClose={() => setOpen(null)} />}</AnimatePresence>
    </div>
  )
}
