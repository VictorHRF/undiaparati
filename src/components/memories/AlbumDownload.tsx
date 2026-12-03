import { useState } from 'react'
import { Archive, LayoutGrid } from 'lucide-react'
import { useAdventure } from '../../hooks/useAdventure'
import { buildAlbumZip, buildCollage, downloadBlob } from '../../services/exportService'
import { Button } from '../common/Button'
import { toast } from '../common/Toaster'

export function AlbumDownload({ withCollage = true }: { withCollage?: boolean }) {
  const { memories, store } = useAdventure()
  const [progress, setProgress] = useState<string | null>(null)
  if (!memories.length) return null

  async function zip() {
    setProgress('0%')
    try {
      const { blob, failed } = await buildAlbumZip(memories, (p) => store.ensureUrls(p), (d, t) => setProgress(`${Math.round((d / t) * 100)}%`))
      downloadBlob(blob, `un-dia-para-ti-album-${new Date().toISOString().slice(0, 10)}.zip`)
      toast(failed ? `Álbum descargado (${failed} fotos no se pudieron incluir)` : 'Álbum descargado', failed ? 'error' : 'success')
    } catch (e) {
      toast(`No se pudo crear el ZIP: ${(e as Error).message}`, 'error')
    } finally {
      setProgress(null)
    }
  }

  async function collage() {
    setProgress('collage')
    try {
      const picks = memories.slice(-9)
      const urls = await store.ensureUrls(picks.map((m) => m.storagePath))
      const blob = await buildCollage(picks.map((m) => urls[m.storagePath]).filter(Boolean))
      downloadBlob(blob, 'un-dia-para-ti-collage.png')
    } catch (e) {
      toast(`No se pudo crear el collage: ${(e as Error).message}`, 'error')
    } finally {
      setProgress(null)
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="secondary" size="sm" icon={<Archive className="h-4 w-4" aria-hidden />} loading={!!progress && progress !== 'collage'} onClick={() => void zip()}>
        {progress && progress !== 'collage' ? `Preparando ${progress}` : 'Descargar álbum (ZIP)'}
      </Button>
      {withCollage && (
        <Button variant="ghost" size="sm" icon={<LayoutGrid className="h-4 w-4" aria-hidden />} loading={progress === 'collage'} onClick={() => void collage()}>
          Collage PNG
        </Button>
      )}
    </div>
  )
}
