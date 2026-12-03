import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import type { AdventureState } from '../../types/adventure'
import { messages } from '../../config/messages'
import { gifts } from '../../config/gifts'
import { adventureConfig } from '../../config/adventure'
import { activitySummary } from '../../domain/adventureSelectors'
import { useAction } from '../../hooks/useAdventure'
import { Button } from '../common/Button'
import { celebrate } from '../common/celebrate'
import { FloralCorner, HeartShape, Illustration } from '../illustrations/Illustration'
import { GiftReveal } from '../gifts/GiftReveal'
import { MemoryCapture } from '../memories/MemoryCapture'
import { ChapterShell, ErrorLine, Paragraphs } from '../adventure/pieces'

function Letter({ children }: { children: ReactNode }) {
  return (
    <div className="relative overflow-hidden rounded-[2rem] bg-paper p-7 shadow-lift">
      <FloralCorner className="pointer-events-none absolute -left-6 -top-6 h-28 w-28 opacity-80" />
      <FloralCorner className="pointer-events-none absolute -bottom-6 -right-6 h-28 w-28 rotate-180 opacity-80" />
      <div className="relative font-serif text-lg leading-relaxed text-plum">{children}</div>
    </div>
  )
}

/** Celebración final y resumen (también se usa en la página del álbum final). */
export function FinalCelebration({ state, celebrateOnMount }: { state: AdventureState; celebrateOnMount?: boolean }) {
  const once = useRef(false)
  useEffect(() => {
    if (celebrateOnMount && !once.current) {
      once.current = true
      celebrate('big')
      setTimeout(() => celebrate('hearts'), 900)
    }
  }, [celebrateOnMount])
  const done = activitySummary(state).filter((a) => a.status === 'COMPLETED')
  return (
    <div className="flex flex-col gap-5">
      <Letter>
        <svg viewBox="-10 -4 20 18" className="mx-auto mb-3 h-8 w-8" aria-hidden>
          <HeartShape x={0} y={0} s={1} />
        </svg>
        <Paragraphs lines={messages.final.closing} className="text-center" />
        <p className="mt-4 text-center font-sans text-sm uppercase tracking-[0.25em] text-rose">{adventureConfig.eventDateLabel}</p>
      </Letter>
      <section className="card p-5" aria-label="Lo que vivimos hoy">
        <h2 className="mb-3 text-xl text-plum">Lo que vivimos hoy</h2>
        <ol className="space-y-1.5 text-plum">
          {done.map((a, i) => (
            <li key={a.activityId} className="flex gap-2">
              <span className="font-serif text-rose">{i + 1}.</span> {a.label}
            </li>
          ))}
        </ol>
      </section>
      <section className="card p-5" aria-label="Tus regalos">
        <h2 className="mb-3 text-xl text-plum">Tus regalos</h2>
        <ul className="grid grid-cols-5 gap-2">
          {state.receivedGiftOrder.map((g) => (
            <li key={g} className="flex flex-col items-center gap-1 text-center">
              <Illustration name={gifts[g].illustration} className="h-12 w-12" />
              <span className="text-[10px] leading-tight text-plum-soft">{gifts[g].name}</span>
            </li>
          ))}
        </ul>
      </section>
      <Link to="/cumpleanera/final" className="flex min-h-14 items-center justify-center rounded-2xl bg-rose px-6 text-lg font-semibold text-paper shadow-lift">
        {messages.album.title}
      </Link>
    </div>
  )
}

/** Capítulo 7: íntimo, con poca gamificación. */
export function FinalChapter({ state }: { state: AdventureState }) {
  const { run, pending, error } = useAction()
  const [justFinished, setJustFinished] = useState(false)
  const act = state.activities.final
  const gift = state.gifts['final-gift'].status

  if (state.chapters.final.status === 'COMPLETED' || state.chapters.final.status === 'SKIPPED' || state.finished) {
    return (
      <ChapterShell chapterId="final" quiet>
        <FinalCelebration state={state} celebrateOnMount={justFinished} />
      </ChapterShell>
    )
  }

  if (act.status === 'AVAILABLE') {
    return (
      <ChapterShell chapterId="final" quiet>
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }}>
          <Letter>
            <Paragraphs lines={messages.final.intro} />
          </Letter>
        </motion.div>
        <Button
          size="lg"
          variant="gold"
          block
          loading={pending}
          onClick={async () => {
            const res = await run({ type: 'REVEAL_FIXED_ACTIVITY', activityId: 'final' })
            if (res.ok) celebrate('hearts')
          }}
        >
          {messages.final.button}
        </Button>
        <ErrorLine message={error} />
      </ChapterShell>
    )
  }

  return (
    <ChapterShell chapterId="final" quiet>
      <motion.div className="flex justify-center" initial={{ rotateX: 60, opacity: 0 }} animate={{ rotateX: 0, opacity: 1 }} transition={{ duration: 0.9 }}>
        <Illustration name="envelope" className="h-36 w-36" />
      </motion.div>
      {gift !== 'RECEIVED' ? (
        <GiftReveal giftId="final-gift" waitingText={messages.final.giftWaiting} />
      ) : (
        <>
          <motion.section className="card flex flex-col items-center gap-3 p-6 text-center" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Illustration name="letter-painting" className="h-32 w-32" />
            <h2 className="text-2xl text-plum">{gifts['final-gift'].name}</h2>
            <p className="font-serif text-lg italic text-plum-soft text-balance">«{gifts['final-gift'].message}»</p>
          </motion.section>
          <section className="card flex flex-col gap-3 p-5" aria-label="Guardar fotos">
            <h2 className="text-lg text-plum">¿Guardamos este momento?</h2>
            <MemoryCapture chapterId="final" activityId="final" compact />
          </section>
          <Button
            size="lg"
            block
            loading={pending}
            onClick={async () => {
              const res = await run({ type: 'COMPLETE_ACTIVITY', activityId: 'final' })
              if (res.ok) setJustFinished(true)
            }}
          >
            {messages.final.finishButton}
          </Button>
        </>
      )}
      <ErrorLine message={error} />
    </ChapterShell>
  )
}
