import { Link } from 'react-router'
import { motion } from 'motion/react'
import { Check, ChevronRight, Lock, Gift, Camera, SkipForward } from 'lucide-react'
import { chapters } from '../../config/chapters'
import type { AdventureState, ChapterId } from '../../types/adventure'
import type { Memory } from '../../types/memory'
import { HOME_GIFTS, isDoneStatus } from '../../domain/adventureRules'
import { activityDisplayName, completedChapterCount, progressPercent, receivedGiftCount } from '../../domain/adventureSelectors'
import { gifts } from '../../config/gifts'
import { HOME_ACTIVITY_IDS } from '../../types/adventure'
import { ProgressBar } from '../common/States'
import { Illustration } from '../illustrations/Illustration'

function giftsForChapter(s: AdventureState, id: ChapterId): string[] {
  const ids = id === 'welcome' ? ['flowers'] : id === 'home' ? HOME_ACTIVITY_IDS.map((a) => HOME_GIFTS[a]) : id === 'final' ? ['final-gift'] : []
  return ids.filter((g) => s.gifts[g as keyof typeof s.gifts].status === 'RECEIVED').map((g) => gifts[g as keyof typeof gifts].name)
}

function activitiesForChapter(s: AdventureState, id: ChapterId): string[] {
  const ch = chapters.find((c) => c.id === id)!
  const ids = id === 'home' ? s.home.order : ch.activities
  return ids.filter((a) => s.activities[a].status === 'COMPLETED').map((a) => activityDisplayName(s, a))
}

export function AdventureMap({ state, memories }: { state: AdventureState; memories: Memory[] }) {
  const current = state.currentChapterId
  const currentActivity = state.currentActivityId ? activityDisplayName(state, state.currentActivityId) : null
  return (
    <div className="flex flex-col gap-6">
      <section className="card p-5" aria-label="Progreso">
        <div className="mb-3 flex items-end justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Tu progreso</p>
            <p className="font-serif text-2xl text-plum">
              {completedChapterCount(state)} de {chapters.length} capítulos
            </p>
          </div>
          <p className="flex items-center gap-1 text-sm font-medium text-plum-soft">
            <Gift className="h-4 w-4 text-rose" aria-hidden /> {receivedGiftCount(state)}/5
          </p>
        </div>
        <ProgressBar value={progressPercent(state)} label="Progreso de la aventura" />
        {currentActivity && (
          <p className="mt-3 text-sm text-plum">
            <span className="font-semibold">Ahora:</span> {currentActivity}
          </p>
        )}
      </section>

      <ol className="relative flex flex-col gap-4 pl-2" aria-label="Capítulos">
        <span className="absolute bottom-6 left-[1.85rem] top-6 w-0.5 border-l-2 border-dashed border-blush" aria-hidden />
        {chapters.map((ch, i) => {
          const status = state.chapters[ch.id].status
          const locked = status === 'LOCKED'
          const done = isDoneStatus(status)
          const isCurrent = ch.id === current && !done
          const photos = memories.filter((m) => m.chapterId === ch.id).length
          const content = (
            <motion.div
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className={`relative flex items-start gap-3 rounded-3xl p-3 pr-4 transition ${
                isCurrent ? 'card ring-2 ring-rose/50' : done ? 'bg-paper/80' : locked ? 'opacity-60' : 'bg-paper/70'
              }`}
            >
              <span
                className={`relative z-10 flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-serif text-lg ${
                  done ? (status === 'SKIPPED' ? 'bg-blush text-plum' : 'bg-sage text-paper') : isCurrent ? 'animate-glow bg-rose text-paper' : locked ? 'bg-blush-soft text-plum-soft' : 'bg-gold text-plum'
                }`}
                aria-hidden
              >
                {done ? status === 'SKIPPED' ? <SkipForward className="h-5 w-5" /> : <Check className="h-5 w-5" /> : locked ? <Lock className="h-4 w-4" /> : ch.number}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-rose">
                  Capítulo {ch.number}
                  {status === 'SKIPPED' && ' · omitido'}
                  {status === 'IN_PROGRESS' && ' · en curso'}
                </p>
                <p className="font-serif text-lg leading-snug text-plum">{locked ? ch.mysteryTitle : ch.title}</p>
                {locked && <p className="text-sm text-plum-soft">Se revelará más adelante…</p>}
                {isCurrent && <p className="text-sm text-plum-soft">{ch.teaser}</p>}
                {done && (
                  <div className="mt-1 space-y-0.5 text-sm text-plum-soft">
                    {activitiesForChapter(state, ch.id).map((a) => (
                      <p key={a}>✓ {a}</p>
                    ))}
                    {giftsForChapter(state, ch.id).map((g) => (
                      <p key={g}>🎁 {g}</p>
                    ))}
                    {photos > 0 && (
                      <p className="flex items-center gap-1">
                        <Camera className="h-3.5 w-3.5" aria-hidden /> {photos} {photos === 1 ? 'recuerdo' : 'recuerdos'}
                      </p>
                    )}
                  </div>
                )}
                {isCurrent && (
                  <span className="mt-3 inline-flex min-h-11 items-center gap-1 rounded-2xl bg-rose px-4 font-semibold text-paper">
                    {status === 'IN_PROGRESS' ? 'Continuar' : 'Comenzar'} <ChevronRight className="h-4 w-4" aria-hidden />
                  </span>
                )}
              </div>
              {!locked && !isCurrent && <Illustration name={ch.illustration} className="h-12 w-12 shrink-0" backdrop={false} />}
              {isCurrent && <Illustration name={ch.illustration} className="h-16 w-16 shrink-0 animate-float" />}
            </motion.div>
          )
          return (
            <li key={ch.id}>
              {locked ? (
                <div aria-label={`Capítulo ${ch.number}: bloqueado`}>{content}</div>
              ) : (
                <Link to={`/cumpleanera/capitulo/${ch.id}`} className="block rounded-3xl" aria-label={`Capítulo ${ch.number}: ${ch.title}`}>
                  {content}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
