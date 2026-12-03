import { useAdventure } from '../../hooks/useAdventure'
import { messages } from '../../config/messages'
import { MemoryCapture } from '../../components/memories/MemoryCapture'
import { PendingUploads } from '../../components/memories/PendingUploads'
import { MemoryGallery } from '../../components/memories/MemoryGallery'
import { AlbumDownload } from '../../components/memories/AlbumDownload'
import { Notice } from '../../components/common/States'
import { Loader2 } from 'lucide-react'

export function MemoriesPage() {
  const { state, memories, memoriesLoaded, memoriesError } = useAdventure()
  const chapterId = !state?.started ? 'general' : state.finished ? 'general' : state.currentChapterId
  return (
    <div className="flex flex-col gap-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Nuestro álbum</p>
        <h1 className="text-3xl text-plum">Recuerdos</h1>
        <p className="text-plum-soft">Las fotos de ambos teléfonos aparecen aquí.</p>
      </header>
      <section className="card p-4" aria-label="Agregar fotos">
        <MemoryCapture chapterId={chapterId} activityId={state?.currentActivityId ?? null} compact />
      </section>
      <PendingUploads />
      {memoriesError && <Notice tone="error">No se pudieron cargar las fotos. {memoriesError}</Notice>}
      {!memoriesLoaded ? (
        <div className="flex justify-center p-8">
          <Loader2 className="h-6 w-6 animate-spin text-rose" aria-label="Cargando recuerdos" />
        </div>
      ) : (
        <MemoryGallery memories={memories} emptyText={messages.album.empty} />
      )}
      <AlbumDownload withCollage={false} />
    </div>
  )
}
