import { Link, Navigate, useParams } from 'react-router'
import { Lock } from 'lucide-react'
import { CHAPTER_IDS, type ChapterId } from '../../types/adventure'
import { chapterById } from '../../config/chapters'
import { useAdventure } from '../../hooks/useAdventure'
import { LoadingScreen } from '../../components/common/States'
import { FixedChapter } from '../../components/chapters/FixedChapter'
import { FreeOrderChapter } from '../../components/chapters/FreeOrderChapter'
import { RandomChapter } from '../../components/chapters/RandomChapter'
import { ChoiceChapter } from '../../components/chapters/ChoiceChapter'
import { FinalChapter } from '../../components/chapters/FinalChapter'

export function ChapterPage() {
  const { chapterId } = useParams()
  const { state } = useAdventure()
  if (!state) return <LoadingScreen />
  if (!chapterId || !(CHAPTER_IDS as readonly string[]).includes(chapterId)) return <Navigate to="/cumpleanera" replace />
  const id = chapterId as ChapterId
  if (!state.started || id === 'welcome') return <Navigate to="/cumpleanera" replace />

  if (state.chapters[id].status === 'LOCKED') {
    const ch = chapterById[id]
    return (
      <div className="card flex flex-col items-center gap-3 p-8 text-center">
        <Lock className="h-10 w-10 text-rose" aria-hidden />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Capítulo {ch.number}</p>
        <h1 className="text-2xl text-plum">{ch.mysteryTitle}</h1>
        <p className="text-plum-soft">Este capítulo todavía está guardado bajo llave. Se abrirá cuando terminemos los anteriores.</p>
        <Link to="/cumpleanera" className="mt-2 font-semibold text-rose-deep underline">
          Volver al mapa
        </Link>
      </div>
    )
  }

  switch (chapterById[id].type) {
    case 'FIXED':
      return <FixedChapter state={state} activityId={id as 'breakfast' | 'dessert'} />
    case 'FREE_ORDER':
      return <FreeOrderChapter state={state} />
    case 'RANDOM':
      return <RandomChapter state={state} />
    case 'CHOICE':
      return <ChoiceChapter state={state} />
    case 'FINAL':
      return <FinalChapter state={state} />
    default:
      return <Navigate to="/cumpleanera" replace />
  }
}
