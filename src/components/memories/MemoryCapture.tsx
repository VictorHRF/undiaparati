import { useRef, useState } from 'react'
import { Camera, ImagePlus } from 'lucide-react'
import { Button } from '../common/Button'
import { Notice } from '../common/States'
import { useStore } from '../../hooks/useAdventure'
import type { ActivityId } from '../../types/adventure'
import type { MemoryChapterId } from '../../types/memory'

/**
 * Captura de fotos compatible con Safari iOS y Chrome Android:
 * - «Tomar foto»: <input capture="environment"> abre la cámara solo al pulsar.
 * - «Elegir de la galería»: selección múltiple.
 * No se solicitan permisos de cámara automáticamente.
 */
export function MemoryCapture({
  chapterId,
  activityId,
  onDone,
  compact,
}: {
  chapterId: MemoryChapterId
  activityId: ActivityId | null
  onDone?: (added: number) => void
  compact?: boolean
}) {
  const store = useStore()
  const cameraRef = useRef<HTMLInputElement>(null)
  const galleryRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<{ added: number; errors: string[] } | null>(null)

  async function handle(list: FileList | null) {
    if (!list || list.length === 0) return
    const files = Array.from(list)
    setBusy(true)
    setResult(null)
    try {
      const res = await store.addPhotos(files, { chapterId, activityId })
      setResult(res)
      if (res.added) onDone?.(res.added)
    } finally {
      setBusy(false)
      if (cameraRef.current) cameraRef.current.value = ''
      if (galleryRef.current) galleryRef.current.value = ''
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2'}`}>
        <Button variant="primary" icon={<Camera className="h-5 w-5" aria-hidden />} loading={busy} onClick={() => cameraRef.current?.click()}>
          Tomar foto
        </Button>
        <Button variant="secondary" icon={<ImagePlus className="h-5 w-5" aria-hidden />} disabled={busy} onClick={() => galleryRef.current?.click()}>
          {compact ? 'Galería' : 'Elegir de la galería'}
        </Button>
      </div>
      <input
        ref={cameraRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        aria-label="Tomar foto con la cámara"
        data-testid="camera-input"
        onChange={(e) => void handle(e.target.files)}
      />
      <input
        ref={galleryRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        aria-label="Elegir fotos de la galería"
        data-testid="gallery-input"
        onChange={(e) => void handle(e.target.files)}
      />
      {busy && <p className="text-center text-sm text-plum-soft">Preparando tus fotos…</p>}
      {result && result.added > 0 && (
        <Notice tone="success">
          {result.added === 1 ? '¡Foto guardada en el álbum!' : `¡${result.added} fotos guardadas en el álbum!`} Se subirán aunque se vaya la señal.
        </Notice>
      )}
      {result?.errors.map((e) => (
        <Notice key={e} tone="error">
          {e}
        </Notice>
      ))}
    </div>
  )
}
