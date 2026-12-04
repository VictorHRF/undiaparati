import type { AdventureState } from '../../types/adventure'
import { fixedActivities } from '../../config/activities'
import { messages } from '../../config/messages'
import { isDoneStatus } from '../../domain/adventureRules'
import { useAction } from '../../hooks/useAdventure'
import { useLocalStep } from '../../hooks/useLocalStep'
import { Button } from '../common/Button'
import { celebrate, celebrateAfterReveal } from '../common/celebrate'
import { ArtOrPhoto } from '../illustrations/Illustration'
import { ChapterShell, ErrorLine, PhotoPrompt } from '../adventure/pieces'
import { MysteryCardSelector } from '../mystery/MysteryCardSelector'
import { breakfastCards, dessertCards } from '../../config/mysteryCards'
import { ChapterDone } from './ChapterDone'

/**
 * Capítulos 2 y 6: tres tarjetas misteriosas distintas que llevan a la misma
 * actividad fija (FIXED_OUTCOME). La tarjeta elegida se guarda en Supabase.
 */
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

  const cards = activityId === 'breakfast' ? breakfastCards : dessertCards
  const selectedIndex = state.mystery?.[activityId === 'breakfast' ? 'breakfastCard' : 'dessertCard'] ?? null

  return (
    <ChapterShell chapterId={cfg.chapterId}>
      {!revealed && (
        <>
          <p className="font-serif text-lg leading-relaxed text-plum text-balance">{text.intro}</p>
          <p className="text-center text-sm font-medium text-rose-deep">{text.pickHint}</p>
        </>
      )}
      <MysteryCardSelector
        kind="FIXED_OUTCOME"
        cards={cards}
        revealed={revealed}
        selectedIndex={selectedIndex}
        pending={pending}
        testIdPrefix={`${activityId}-card`}
        ariaLabel="Elige una tarjeta"
        onSelect={async (cardIndex) => {
          const res = await run({ type: 'REVEAL_FIXED_ACTIVITY', activityId, cardIndex })
          if (res.ok) celebrateAfterReveal('small')
          return res.ok
        }}
        reveal={
          <div className="card flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <ArtOrPhoto imageUrl={cfg.imageUrl} illustration={cfg.illustration} alt={cfg.revealTitle} className="h-36 w-36" />
            <h2 className="text-2xl text-plum text-balance">{cfg.revealTitle}</h2>
            <p className="text-plum-soft text-balance">{cfg.revealText}</p>
          </div>
        }
      />
      {revealed && (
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
