import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Gift as GiftIcon } from 'lucide-react'
import type { GiftId } from '../../types/adventure'
import { gifts } from '../../config/gifts'
import { useAction, useAdventure } from '../../hooks/useAdventure'
import { Button } from '../common/Button'
import { celebrate } from '../common/celebrate'
import { ArtOrPhoto, Illustration } from '../illustrations/Illustration'
import { ErrorLine } from '../adventure/pieces'

/**
 * Regalo desbloqueado → caja que se agita → «Ábrela» (abre la tapa) →
 * invita a recibirlo físicamente → «Ya lo recibí» registra la recepción →
 * se revela el nombre y el mensaje.
 */
export function GiftReveal({
  giftId,
  onReceivedNow,
  onContinue,
  waitingText,
  continueLabel = 'Continuar',
}: {
  giftId: GiftId
  /** Se llama justo después de registrar la recepción. */
  onReceivedNow?: () => void
  /** Botón para seguir después de ver el mensaje del regalo. */
  onContinue?: () => void
  waitingText?: string
  continueLabel?: string
}) {
  const { state } = useAdventure()
  const { run, pending, error } = useAction()
  const [opened, setOpened] = useState(false)
  const status = state?.gifts[giftId].status
  const g = gifts[giftId]

  if (status === 'RECEIVED') {
    return (
      <motion.section className="card flex flex-col items-center gap-3 p-6 text-center" initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}>
        <ArtOrPhoto imageUrl={g.imageUrl} illustration={g.illustration} alt={g.name} className="h-32 w-32" />
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Tu regalo</p>
        <h2 className="text-2xl text-plum">{g.name}</h2>
        <p className="font-serif text-lg italic text-plum-soft text-balance">«{g.message}»</p>
        {onContinue && (
          <Button onClick={onContinue} block>
            {continueLabel}
          </Button>
        )}
      </motion.section>
    )
  }

  return (
    <section className="card flex flex-col items-center gap-4 p-6 text-center" aria-live="polite">
      <AnimatePresence mode="wait">
        {!opened ? (
          <motion.button
            key="closed"
            type="button"
            onClick={() => {
              setOpened(true)
              celebrate('small')
            }}
            className="flex flex-col items-center gap-2"
            exit={{ scale: 1.15, opacity: 0 }}
            aria-label="Abrir la caja de regalo"
          >
            <span className="animate-wiggle inline-block">
              <Illustration name="gift-box" className="h-36 w-36" />
            </span>
            <span className="font-serif text-xl text-plum">¡Desbloqueaste un regalo!</span>
            <span className="text-sm text-plum-soft">Toca la caja para abrirla</span>
          </motion.button>
        ) : (
          <motion.div key="open" className="flex flex-col items-center gap-3" initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>
            <motion.div initial={{ rotate: -8, scale: 0.8 }} animate={{ rotate: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 200 }}>
              <GiftIcon className="h-16 w-16 text-rose" aria-hidden />
            </motion.div>
            <p className="font-serif text-xl text-plum text-balance">{waitingText ?? 'Hay un regalo esperándote. Pídeme que te lo entregue.'}</p>
            <p className="text-sm text-plum-soft">Cuando lo tengas en tus manos, confírmalo aquí.</p>
          </motion.div>
        )}
      </AnimatePresence>
      <Button
        variant="gold"
        size="lg"
        block
        loading={pending}
        disabled={!opened}
        onClick={async () => {
          const res = await run({ type: 'RECEIVE_GIFT', giftId })
          if (res.ok || res.benign) {
            celebrate('hearts')
            onReceivedNow?.()
          }
        }}
      >
        Ya lo recibí
      </Button>
      <ErrorLine message={error} />
    </section>
  )
}
