import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { ChevronRight } from 'lucide-react'
import type { ActivityId, ChapterId } from '../../types/adventure'
import { chapterById } from '../../config/chapters'
import { nextChapter, isDoneStatus } from '../../domain/adventureRules'
import { useAdventure } from '../../hooks/useAdventure'
import { MemoryCapture } from '../memories/MemoryCapture'
import { Illustration } from '../illustrations/Illustration'

/** Vista de capítulo terminado: resumen, recuerdos y enlace al siguiente. */
export function ChapterDone({ chapterId, activityId = null, children }: { chapterId: ChapterId; activityId?: ActivityId | null; children?: ReactNode }) {
  const { state, memories, urls } = useAdventure()
  const ch = chapterById[chapterId]
  const next = nextChapter(chapterId)
  const nextStatus = next && state ? state.chapters[next].status : null
  const canGoNext = next && nextStatus && nextStatus !== 'LOCKED' && !isDoneStatus(nextStatus)
  const photos = memories.filter((m) => m.chapterId === chapterId).slice(-4)
  const skipped = state?.chapters[chapterId].status === 'SKIPPED'

  return (
    <motion.section className="flex flex-col gap-4" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
      <div className="card flex flex-col items-center gap-2 p-6 text-center">
        <Illustration name={ch.illustration} className="h-24 w-24" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-deep">{skipped ? 'Capítulo omitido' : 'Capítulo completado'}</p>
        <h2 className="text-2xl text-plum">{ch.title}</h2>
        {children}
      </div>

      {photos.length > 0 && (
        <div className="grid grid-cols-4 gap-2" aria-label="Recuerdos del capítulo">
          {photos.map((m, i) => (
            <Link key={m.id} to="/cumpleanera/recuerdos" aria-label="Ver en recuerdos" className="block bg-paper p-1 pb-3 shadow-card" style={{ borderRadius: 4, rotate: `${[-2, 1.5, -1, 2][i % 4]}deg` }}>
              {urls[m.thumbnailPath ?? m.storagePath] ? (
                <img src={urls[m.thumbnailPath ?? m.storagePath]} alt="" className="aspect-square w-full object-cover" loading="lazy" />
              ) : (
                <div className="aspect-square w-full bg-blush-soft" />
              )}
            </Link>
          ))}
        </div>
      )}

      <details className="card p-4">
        <summary className="cursor-pointer font-semibold text-plum">Agregar más fotos de este momento</summary>
        <div className="mt-3">
          <MemoryCapture chapterId={chapterId} activityId={activityId} compact />
        </div>
      </details>

      {canGoNext ? (
        <Link
          to={`/cumpleanera/capitulo/${next}`}
          className="flex min-h-14 items-center justify-center gap-2 rounded-2xl bg-rose px-6 text-lg font-semibold text-paper shadow-lift"
        >
          Continuar al capítulo {chapterById[next].number} <ChevronRight className="h-5 w-5" aria-hidden />
        </Link>
      ) : (
        <Link to="/cumpleanera" className="flex min-h-12 items-center justify-center rounded-2xl bg-paper px-6 font-semibold text-plum shadow-card">
          Volver al mapa
        </Link>
      )}
    </motion.section>
  )
}
