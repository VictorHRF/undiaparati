import { CloudUpload, Loader2, RotateCw, X } from 'lucide-react'
import { useAdventure } from '../../hooks/useAdventure'

export function PendingUploads({ filterChapter }: { filterChapter?: string }) {
  const { pendingUploads, store, online } = useAdventure()
  const items = filterChapter ? pendingUploads.filter((p) => p.chapterId === filterChapter) : pendingUploads
  if (!items.length) return null
  const hasErrors = items.some((i) => i.status === 'error')
  return (
    <section className="card p-4" aria-label="Fotos pendientes de subir">
      <div className="mb-3 flex items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-plum">
          <CloudUpload className="h-4 w-4" aria-hidden />
          {items.length === 1 ? '1 foto por subir' : `${items.length} fotos por subir`}
        </p>
        {(hasErrors || !online) && (
          <button type="button" className="inline-flex items-center gap-1 text-sm font-medium text-rose-deep" onClick={() => void store.uploads.retryAll()}>
            <RotateCw className="h-4 w-4" aria-hidden /> Reintentar
          </button>
        )}
      </div>
      {!online && <p className="mb-2 text-xs text-plum-soft">Sin conexión: se guardaron en el teléfono y se subirán solas al volver la señal.</p>}
      <ul className="grid grid-cols-4 gap-2">
        {items.map((p) => (
          <li key={p.id} className="relative">
            <img src={p.previewUrl} alt="Foto pendiente" className={`aspect-square w-full rounded-xl object-cover ${p.status === 'error' ? 'opacity-60' : ''}`} />
            <span className="absolute inset-x-1 bottom-1 flex items-center justify-center rounded-lg bg-plum/70 px-1 py-0.5 text-[10px] text-paper">
              {p.status === 'uploading' ? <Loader2 className="h-3 w-3 animate-spin" aria-label="Subiendo" /> : p.status === 'error' ? 'Error' : 'Pendiente'}
            </span>
            <button
              type="button"
              aria-label="Descartar foto pendiente"
              className="absolute -right-1 -top-1 rounded-full bg-paper p-1 text-plum shadow"
              onClick={() => {
                if (confirm('¿Descartar esta foto? No se subirá al álbum.')) void store.uploads.discard(p.id)
              }}
            >
              <X className="h-3 w-3" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {items.find((i) => i.lastError && i.status === 'error') && (
        <p className="mt-2 text-xs text-[#7d2f2a]">{items.find((i) => i.lastError && i.status === 'error')!.lastError}</p>
      )}
    </section>
  )
}
