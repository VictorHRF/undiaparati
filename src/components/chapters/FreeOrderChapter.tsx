import { useEffect, useState } from 'react'
import { motion } from 'motion/react'
import { Check, Clock, Gift } from 'lucide-react'
import { HOME_ACTIVITY_IDS, type AdventureState, type GiftId, type HomeActivityId } from '../../types/adventure'
import { homeActivities } from '../../config/activities'
import { gifts } from '../../config/gifts'
import { messages } from '../../config/messages'
import { HOME_GIFTS, isDoneStatus } from '../../domain/adventureRules'
import { homeProgress } from '../../domain/adventureSelectors'
import { useAction } from '../../hooks/useAdventure'
import { useLocalStep } from '../../hooks/useLocalStep'
import { Button } from '../common/Button'
import { ConfirmationDialog } from '../common/ConfirmationDialog'
import { celebrate } from '../common/celebrate'
import { ArtOrPhoto, Illustration } from '../illustrations/Illustration'
import { GiftReveal } from '../gifts/GiftReveal'
import { ChapterShell, ErrorLine, FlipCard, MysteryFace, PhotoPrompt } from '../adventure/pieces'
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

function CurrentActivity({ state, id, justChosen }: { state: AdventureState; id: HomeActivityId; justChosen: boolean }) {
  const cfg = homeActivities[id]
  const { run, pending, error } = useAction()
  const [flipped, setFlipped] = useState(!justChosen)
  useEffect(() => {
    if (!justChosen) return
    const t = setTimeout(() => setFlipped(true), 250)
    return () => clearTimeout(t)
  }, [justChosen])
  return (
    <div className="flex flex-col gap-4">
      <Counters state={state} />
      <FlipCard
        flipped={flipped}
        minHeight="min-h-[25rem]"
        front={<MysteryFace label={cfg.mysteryName} hint={cfg.hint} />}
        back={
          <div className="card flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
            <ArtOrPhoto imageUrl={cfg.imageUrl} illustration={cfg.illustration} alt={cfg.name} className="h-32 w-32" />
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">{cfg.mysteryName}</p>
            <h2 className="text-2xl text-plum text-balance">{cfg.name}</h2>
            <p className="text-plum-soft text-balance">{cfg.revealText}</p>
            <p className="flex items-center gap-1 text-sm text-plum-soft">
              <Clock className="h-4 w-4" aria-hidden /> ~{cfg.durationMinutes} minutos
            </p>
            <p className="flex items-center gap-1 rounded-full bg-gold/25 px-3 py-1 text-sm font-medium text-gold-deep">
              <Gift className="h-4 w-4" aria-hidden /> {messages.home.rewardHint}
            </p>
          </div>
        }
      />
      <Button
        size="lg"
        variant="gold"
        block
        loading={pending}
        onClick={async () => {
          const res = await run({ type: 'COMPLETE_ACTIVITY', activityId: id })
          if (res.ok) celebrate('small')
        }}
      >
        {messages.home.finishButton}
      </Button>
      {state.activities[id].status === 'IN_PROGRESS' && <p className="text-center text-xs text-plum-soft">Disfrútenlo; esta pantalla te esperará aquí.</p>}
      <ErrorLine message={error} />
    </div>
  )
}

/** Capítulo 3: tres actividades obligatorias en el orden que ella elija. */
export function FreeOrderChapter({ state }: { state: AdventureState }) {
  const { run, pending, error } = useAction()
  const [photoFor, setPhotoFor] = useLocalStep<HomeActivityId>('photos:home')
  const [giftShown, setGiftShown] = useLocalStep<GiftId>('gift:home')
  const [choosing, setChoosing] = useState<HomeActivityId | null>(null)
  const [justChosen, setJustChosen] = useState<HomeActivityId | null>(null)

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

  if (current) {
    return (
      <ChapterShell chapterId="home">
        <CurrentActivity state={state} id={current} justChosen={justChosen === current} />
      </ChapterShell>
    )
  }

  if (chapterDone) {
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

  return (
    <ChapterShell chapterId="home">
      <p className="font-serif text-lg leading-relaxed text-plum text-balance">{messages.home.intro}</p>
      <Counters state={state} />
      <ul className="grid gap-3">
        {HOME_ACTIVITY_IDS.map((id, i) => {
          const cfg = homeActivities[id]
          const status = state.activities[id].status
          const done = isDoneStatus(status)
          const gift = gifts[HOME_GIFTS[id]]
          return (
            <motion.li key={id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.08 }}>
              {done ? (
                <div className="card flex items-center gap-3 p-4">
                  <Illustration name={cfg.illustration} className="h-14 w-14 shrink-0" />
                  <div className="flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wider text-sage-deep">
                      <Check className="mr-1 inline h-3.5 w-3.5" aria-hidden />
                      {status === 'SKIPPED' ? 'Omitida' : 'Completada'}
                    </p>
                    <p className="font-serif text-lg text-plum">{cfg.name}</p>
                    {state.gifts[gift.id].status === 'RECEIVED' && <p className="text-sm text-plum-soft">🎁 {gift.name}</p>}
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  disabled={pending || status !== 'AVAILABLE'}
                  onClick={() => setChoosing(id)}
                  className="block h-36 w-full text-left transition active:scale-[0.98] disabled:opacity-60"
                  aria-label={`Elegir: ${cfg.mysteryName}`}
                >
                  <MysteryFace label={cfg.mysteryName} hint={cfg.hint} small />
                </button>
              )}
            </motion.li>
          )
        })}
      </ul>
      <ErrorLine message={error} />
      <ConfirmationDialog
        open={!!choosing}
        title={choosing ? `¿Elegimos «${homeActivities[choosing].mysteryName}»?` : ''}
        confirmLabel="¡Sí, esta!"
        cancelLabel="Mejor otra"
        loading={pending}
        onCancel={() => setChoosing(null)}
        onConfirm={async () => {
          if (!choosing) return
          const id = choosing
          const res = await run({ type: 'SELECT_HOME_ACTIVITY', activityId: id })
          setChoosing(null)
          if (res.ok) setJustChosen(id)
        }}
      >
        {choosing && homeActivities[choosing].hint}
      </ConfirmationDialog>
    </ChapterShell>
  )
}
