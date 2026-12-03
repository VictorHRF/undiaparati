import type { AdventureState } from '../../types/adventure'
import { fixedActivities } from '../../config/activities'
import { messages } from '../../config/messages'
import { isDoneStatus } from '../../domain/adventureRules'
import { useAction } from '../../hooks/useAdventure'
import { useLocalStep } from '../../hooks/useLocalStep'
import { Button } from '../common/Button'
import { celebrate } from '../common/celebrate'
import { ArtOrPhoto } from '../illustrations/Illustration'
import { ChapterShell, ErrorLine, FlipCard, MysteryFace, PhotoPrompt } from '../adventure/pieces'
import { ChapterDone } from './ChapterDone'

/** Capítulos 2 y 6: una sola actividad fija que se revela con una tarjeta misteriosa. */
export function FixedChapter({ state, activityId }: { state: AdventureState; activityId: 'breakfast' | 'dessert' }) {
  const cfg = fixedActivities[activityId]
  const text = messages[activityId]
  const { run, pending, error } = useAction()
  const [photoStep, setPhotoStep] = useLocalStep<'show'>(`photos:${activityId}`)
  const act = state.activities[activityId]
  const chapterDone = isDoneStatus(state.chapters[cfg.chapterId].status)
  const revealed = act.status === 'IN_PROGRESS' || isDoneStatus(act.status)

  if (photoStep === 'show') {
    return (
      <ChapterShell chapterId={cfg.chapterId}>
        <PhotoPrompt chapterId={cfg.chapterId} activityId={activityId} onFinish={() => setPhotoStep(null)} />
      </ChapterShell>
    )
  }

  if (chapterDone) {
    return (
      <ChapterShell chapterId={cfg.chapterId}>
        <ChapterDone chapterId={cfg.chapterId} activityId={activityId}>
          <p className="font-serif text-lg italic text-plum-soft">{cfg.revealTitle}</p>
        </ChapterDone>
      </ChapterShell>
    )
  }

  return (
    <ChapterShell chapterId={cfg.chapterId}>
      {!revealed && <p className="font-serif text-lg leading-relaxed text-plum text-balance">{text.intro}</p>}
      <FlipCard
        flipped={revealed}
        minHeight="min-h-[22rem]"
        front={<MysteryFace label="Una sorpresa para ti" hint={activityId === 'breakfast' ? 'Algo delicioso te espera…' : 'Algo dulce te espera…'} />}
        back={
          <div className="card flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <ArtOrPhoto imageUrl={cfg.imageUrl} illustration={cfg.illustration} alt={cfg.revealTitle} className="h-36 w-36" />
            <h2 className="text-2xl text-plum text-balance">{cfg.revealTitle}</h2>
            <p className="text-plum-soft text-balance">{cfg.revealText}</p>
          </div>
        }
      />
      {!revealed ? (
        <Button
          size="lg"
          block
          loading={pending}
          onClick={async () => {
            const res = await run({ type: 'REVEAL_FIXED_ACTIVITY', activityId })
            if (res.ok) celebrate('small')
          }}
        >
          {text.button}
        </Button>
      ) : (
        <Button
          size="lg"
          variant="gold"
          block
          loading={pending}
          onClick={async () => {
            const res = await run({ type: 'COMPLETE_ACTIVITY', activityId })
            if (res.ok) {
              celebrate('big')
              setPhotoStep('show')
            }
          }}
        >
          {text.finishButton}
        </Button>
      )}
      <ErrorLine message={error} />
    </ChapterShell>
  )
}
