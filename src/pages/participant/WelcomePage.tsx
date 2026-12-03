import { useNavigate } from 'react-router'
import { motion } from 'motion/react'
import { adventureConfig } from '../../config/adventure'
import { messages } from '../../config/messages'
import { gifts } from '../../config/gifts'
import { useAction, useAdventure } from '../../hooks/useAdventure'
import { Button } from '../../components/common/Button'
import { celebrate } from '../../components/common/celebrate'
import { ArtOrPhoto, FloralCorner, Illustration } from '../../components/illustrations/Illustration'
import { ErrorLine, Paragraphs, PhotoPrompt } from '../../components/adventure/pieces'

export type WelcomeStep = 'gift' | 'photos'

/** Capítulo 1: portada, felicitación e inicio de la aventura. */
export function WelcomePage({ step, setStep }: { step: WelcomeStep | null; setStep: (s: WelcomeStep | null) => void }) {
  const { state } = useAdventure()
  const { run, pending, error } = useAction()
  const navigate = useNavigate()
  const started = !!state?.started

  if (step === 'photos') {
    return (
      <PhotoPrompt
        chapterId="welcome"
        activityId={null}
        title="¿Una foto con tus flores?"
        onFinish={() => {
          setStep(null)
          navigate('/cumpleanera', { replace: true })
        }}
      />
    )
  }

  if (step === 'gift') {
    return (
      <motion.section className="card flex flex-col items-center gap-4 p-7 text-center" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-rose">{messages.welcome.firstGiftTitle}</p>
        <motion.div initial={{ rotate: -10 }} animate={{ rotate: 0 }} transition={{ type: 'spring', stiffness: 120 }}>
          <Illustration name="bouquet" className="h-40 w-40" />
        </motion.div>
        <h2 className="text-3xl text-plum">{gifts.flowers.name}</h2>
        <p className="font-serif text-lg italic text-plum-soft text-balance">{messages.welcome.firstGiftText}</p>
        <Button size="lg" block onClick={() => setStep('photos')}>
          Continuar
        </Button>
      </motion.section>
    )
  }

  return (
    <div className="relative flex flex-col items-center gap-6 pt-4 text-center">
      <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8 }} className="flex flex-col items-center gap-2">
        <p className="text-xs font-semibold uppercase tracking-[0.35em] text-rose">{adventureConfig.eventDateLabel}</p>
        <h1 className="text-5xl leading-none text-plum sm:text-6xl">{adventureConfig.appName}</h1>
        <p className="font-serif text-lg italic text-plum-soft">{adventureConfig.subtitle}</p>
      </motion.div>

      <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: 0.3, type: 'spring', stiffness: 90 }} className="relative">
        <ArtOrPhoto imageUrl={adventureConfig.welcomePhotoUrl} illustration="bouquet" alt="Flores para la cumpleañera" className="h-52 w-52 animate-float" />
      </motion.div>

      <motion.div
        className="relative w-full overflow-hidden rounded-[2rem] bg-paper p-7 text-left shadow-lift"
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.7 }}
      >
        <FloralCorner className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rotate-90 opacity-70" />
        <h2 className="mb-4 text-3xl text-plum">{messages.welcome.greeting}</h2>
        <Paragraphs lines={messages.welcome.paragraphs} className="font-serif text-lg leading-relaxed text-plum" />
      </motion.div>

      <motion.div className="w-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1 }}>
        {started ? (
          <Button size="lg" block onClick={() => navigate('/cumpleanera', { replace: true })}>
            {messages.welcome.continueButton}
          </Button>
        ) : (
          <Button
            size="lg"
            block
            loading={pending}
            className="animate-glow"
            onClick={async () => {
              setStep('gift')
              const res = await run({ type: 'START_ADVENTURE' })
              if (res.ok || res.benign) celebrate('big')
              else setStep(null)
            }}
          >
            {messages.welcome.startButton}
          </Button>
        )}
        <ErrorLine message={error} />
      </motion.div>
    </div>
  )
}
