import { useState } from 'react'
import { useAdventure } from '../../hooks/useAdventure'
import { chapters } from '../../config/chapters'
import { homeActivities } from '../../config/activities'
import { HOME_ACTIVITY_IDS, type ActivityId } from '../../types/adventure'
import type { MemoryChapterId } from '../../types/memory'
import { MemoryCapture } from '../../components/memories/MemoryCapture'
import { PendingUploads } from '../../components/memories/PendingUploads'
import { MemoryGallery } from '../../components/memories/MemoryGallery'
import { AlbumDownload } from '../../components/memories/AlbumDownload'
import { Button } from '../../components/common/Button'
import { Notice } from '../../components/common/States'
import { toast } from '../../components/common/Toaster'
import { Panel } from '../../components/admin/adminPieces'

export function AdminMemoriesPage() {
  const { state, memories, store, memoriesError } = useAdventure()
  const defaultChapter: MemoryChapterId = state?.started ? state.currentChapterId : 'general'
  const [target, setTarget] = useState<{ chapterId: MemoryChapterId; activityId: ActivityId | null } | null>(null)
  const chapterId = target?.chapterId ?? defaultChapter
  const activityId = target ? target.activityId : (state?.currentActivityId ?? null)
  const [cleaning, setCleaning] = useState(false)

  type Opt = { value: string; label: string; chapterId: MemoryChapterId; activityId: ActivityId | null }
  const options: Opt[] = [
    ...chapters.flatMap((c): Opt[] =>
      c.id === 'home'
        ? HOME_ACTIVITY_IDS.map((a) => ({ value: `home:${a}`, label: `3. ${homeActivities[a].name}`, chapterId: 'home' as const, activityId: a as ActivityId }))
        : [{ value: c.id, label: `${c.number}. ${c.title}`, chapterId: c.id, activityId: (c.activities[0] ?? null) as ActivityId | null }],
    ),
    { value: 'general', label: 'General (sin capítulo)', chapterId: 'general', activityId: null },
  ]
  const currentValue = chapterId === 'home' && activityId ? `home:${activityId}` : chapterId

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Agregar fotos">
        <label className="mb-3 grid gap-1 text-xs font-semibold text-plum-soft">
          Asociar a
          <select
            value={currentValue}
            onChange={(e) => {
              const o = options.find((x) => x.value === e.target.value)!
              setTarget({ chapterId: o.chapterId, activityId: o.activityId })
            }}
            className="min-h-11 rounded-lg border border-blush bg-cream px-3 text-sm font-normal text-plum"
          >
            {options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </label>
        <MemoryCapture chapterId={chapterId} activityId={activityId} compact />
      </Panel>
      <PendingUploads />
      <Panel title={`Álbum compartido (${memories.length})`} actions={<AlbumDownload />}>
        {memoriesError && <Notice tone="error">{memoriesError}</Notice>}
        <MemoryGallery memories={memories} admin />
      </Panel>
      <Panel title="Mantenimiento">
        <p className="mb-2 text-sm text-plum-soft">Borra de Storage archivos sin metadatos (subidas interrumpidas hace más de 15 minutos).</p>
        <Button
          size="sm"
          variant="secondary"
          loading={cleaning}
          onClick={async () => {
            setCleaning(true)
            const res = await store.cleanOrphans()
            setCleaning(false)
            toast(res.error ? `Error: ${res.error}` : `${res.removed} archivos huérfanos eliminados`, res.error ? 'error' : 'success')
          }}
        >
          Limpiar archivos huérfanos
        </Button>
      </Panel>
    </div>
  )
}
