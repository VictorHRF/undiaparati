import { Clock, Gift } from 'lucide-react'
import { HOME_ACTIVITY_IDS, type AdventureState, type GiftId, type HomeActivityId } from '../../types/adventure'
import { homeActivities } from '../../config/activities'
import { gifts } from '../../config/gifts'
import { fillTemplate, messages } from '../../config/messages'
import { homeCardsForRound } from '../../config/mysteryCards'
import { HOME_GIFTS, isDoneStatus } from '../../domain/adventureRules'
import { homeProgress } from '../../domain/adventureSelectors'
import { useAction } from '../../hooks/useAdventure'
import { useLocalStep } from '../../hooks/useLocalStep'
import { Button } from '../common/Button'
import { celebrate, celebrateAfterReveal } from '../common/celebrate'
import { ArtOrPhoto } from '../illustrations/Illustration'
import { GiftReveal } from '../gifts/GiftReveal'
import { ChapterShell, ErrorLine, PhotoPrompt } from '../adventure/pieces'
import { MysteryCardSelector } from '../mystery/MysteryCardSelector'
import { ChapterDone } from './ChapterDone'

const activityOfGift = (g: GiftId) => HOME_ACTIVITY_IDS.find((a) => HOME_GIFTS[a] === g)!

function Counters({ state }: { state: AdventureState }) {
  const p = homeProgress(state)
  return (
    <div className="grid grid-cols-2 gap-2 text-center text-sm">
      <p className="rounded-2xl bg-paper px-3 py-2 text-plum shadow-card">
        <strong className="block font-serif text-xl">{p.completed} de 3</strong> aventuras completadas
      </p>
      <p className="rounded-2xl bg-paper px-3 py-2 text-plum shadow-card">
        <strong className="block font-serif text-xl">{p.giftsReceived} de 3</strong> regalos conseguidos
      </p>
    </div>
  )
}

function ActivityReveal({ id }: { id: HomeActivityId }) {
  const cfg = homeActivities[id]
  return (
    <div className="card flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
      <ArtOrPhoto imageUrl={cfg.imageUrl} illustration={cfg.illustration} alt={cfg.name} className="h-32 w-32" />
      <h2 className="text-2xl text-plum text-balance">{cfg.name}</h2>
      <p className="text-plum-soft text-balance">{cfg.revealText}</p>
      <p className="flex items-center gap-1 text-sm text-plum-soft">
        <Clock className="h-4 w-4" aria-hidden /> ~{cfg.durationMinutes} minutos
      </p>
      <p className="flex items-center gap-1 rounded-full bg-gold/25 px-3 py-1 text-sm font-medium text-gold-deep">
        <Gift className="h-4 w-4" aria-hidden /> {messages.home.rewardHint}
      </p>
    </div>
  )
}

/**
 * Una ronda (RANDOM_PENDING): tres tarjetas; al elegir una, el servidor sortea
 * una actividad pendiente y la deja en curso. La misma instancia muestra la
 * elección y la actividad revelada para animar el giro.
 */
function HomeRound({ state, round, current, cardIndex }: { state: AdventureState; round: number; current: HomeActivityId | null; cardIndex: number | null }) {
  const { run, pending, error } = useAction()
  const otherActivity = state.currentActivityId !== null && state.currentActivityId !== current
  return (
    <>
      {!current && <p className="font-serif text-lg leading-relaxed text-plum text-balance">{messages.home.intro}</p>}
      <Counters state={state} />
      <p className="text-center text-xs font-semibold uppercase tracking-[0.2em] text-rose">
        {fillTemplate(messages.home.roundLabel, { round, total: HOME_ACTIVITY_IDS.length })}
      </p>
      {!current && state.home.order.length > 0 && (
        <p className="text-center text-sm text-plum-soft">Ya vivimos: {state.home.order.map((a) => homeActivities[a].name).join(' · ')}</p>
      )}
      {!current && <p className="text-center text-sm font-medium text-rose-deep">{messages.home.pickHint}</p>}
      <MysteryCardSelector
        kind="RANDOM_PENDING"
        cards={homeCardsForRound(round)}
        revealed={current !== null}
        selectedIndex={cardIndex}
        pending={pending}
        locked={otherActivity}
        testIdPrefix={`home-r${round}-card`}
        ariaLabel={`Tarjetas de la ronda ${round}`}
        onSelect={async (index) => {
          const res = await run({ type: 'DRAW_HOME_ACTIVITY', cardIndex: index })
          if (res.ok) celebrateAfterReveal('small')
          return res.ok
        }}
        reveal={current ? <ActivityReveal id={current} /> : null}
      />
      {current && (
        <>
          <Button
            size="lg"
            variant="gold"
            block
            loading={pending}
            onClick={async () => {
              const res = await run({ type: 'COMPLETE_ACTIVITY', activityId: current })
              if (res.ok) celebrate('small')
            }}
          >
            {messages.home.finishButton}
          </Button>
          <p className="text-center text-xs text-plum-soft">Disfrútenlo; esta pantalla te esperará aquí.</p>
        </>
      )}
      <ErrorLine message={error} />
    </>
  )
}

/**
 * Capítulo 3: tres actividades obligatorias descubiertas en tres rondas de
 * tarjetas misteriosas. El orden lo decide el sorteo del servidor.
 */
export function FreeOrderChapter({ state }: { state: AdventureState }) {
  const [photoFor, setPhotoFor] = useLocalStep<HomeActivityId>('photos:home')
  const [giftShown, setGiftShown] = useLocalStep<GiftId>('gift:home')

  const current = HOME_ACTIVITY_IDS.find((a) => state.activities[a].status === 'IN_PROGRESS') ?? null
  const unlockedGift = state.home.order.map((a) => HOME_GIFTS[a]).find((g) => state.gifts[g].status === 'UNLOCKED') ?? null
  const giftToShow = unlockedGift ?? giftShown
  const chapterDone = isDoneStatus(state.chapters.home.status)

  if (photoFor) {
    return (
      <ChapterShell chapterId="home">
        <PhotoPrompt
          chapterId="home"
          activityId={photoFor}
          title={`¿Guardamos este momento de ${homeActivities[photoFor].name.toLowerCase()}?`}
          onFinish={() => {
            setPhotoFor(null)
            if (chapterDone) celebrate('big')
          }}
        />
      </ChapterShell>
    )
  }

  if (giftToShow) {
    return (
      <ChapterShell chapterId="home">
        <Counters state={state} />
        <GiftReveal
          giftId={giftToShow}
          onReceivedNow={() => setGiftShown(giftToShow)}
          onContinue={() => {
            setGiftShown(null)
            setPhotoFor(activityOfGift(giftToShow))
          }}
        />
      </ChapterShell>
    )
  }

  if (chapterDone && !current) {
    return (
      <ChapterShell chapterId="home">
        <ChapterDone chapterId="home">
          <p className="text-plum-soft text-balance">{messages.home.chapterDone}</p>
          <ol className="mt-2 space-y-1 text-left text-sm text-plum">
            {state.home.order.map((a, i) => (
              <li key={a}>
                {i + 1}. {homeActivities[a].name} → <strong>{gifts[HOME_GIFTS[a]].name}</strong>
              </li>
            ))}
          </ol>
        </ChapterDone>
      </ChapterShell>
    )
  }

  // Ronda en curso: la que registró el sorteo de la actividad actual o la siguiente por descubrir.
  const record = current ? [...(state.mystery?.homeRounds ?? [])].reverse().find((r) => r.activityId === current) ?? null : null
  const doneCount = HOME_ACTIVITY_IDS.filter((a) => isDoneStatus(state.activities[a].status)).length
  const round = record?.round ?? Math.min(doneCount + 1, HOME_ACTIVITY_IDS.length)

  return (
    <ChapterShell chapterId="home">
      <HomeRound key={`round-${round}`} state={state} round={round} current={current} cardIndex={record?.cardIndex ?? null} />
    </ChapterShell>
  )
}
