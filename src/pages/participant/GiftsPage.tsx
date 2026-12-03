import { useState } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { Lock } from 'lucide-react'
import { useAdventure } from '../../hooks/useAdventure'
import { giftCollection } from '../../domain/adventureSelectors'
import { gifts } from '../../config/gifts'
import { activityLabels } from '../../config/activities'
import { HOME_GIFTS } from '../../domain/adventureRules'
import { HOME_ACTIVITY_IDS } from '../../types/adventure'
import { LoadingScreen } from '../../components/common/States'
import { ArtOrPhoto, Illustration } from '../../components/illustrations/Illustration'
import { GiftReveal } from '../../components/gifts/GiftReveal'

const fmt = new Intl.DateTimeFormat('es-MX', { hour: 'numeric', minute: '2-digit' })

export function GiftsPage() {
  const { state } = useAdventure()
  const [opening, setOpening] = useState<string | null>(null)
  if (!state) return <LoadingScreen />
  const slots = giftCollection(state)
  const received = slots.filter((s) => s.status === 'RECEIVED').length

  return (
    <div className="flex flex-col gap-5">
      <header>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Tu colección</p>
        <h1 className="text-3xl text-plum">Regalos</h1>
        <p className="text-plum-soft">
          Has recibido {received} de {slots.length} regalos.
        </p>
      </header>
      <ul className="grid gap-4">
        {slots.map((slot, i) => {
          const g = gifts[slot.giftId]
          const homeActivity = HOME_ACTIVITY_IDS.find((a) => HOME_GIFTS[a] === slot.giftId)
          return (
            <motion.li key={slot.giftId} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}>
              {slot.status === 'LOCKED' && (
                <div className="card flex items-center gap-4 p-4 opacity-75" aria-label={`Regalo ${slot.number}: bloqueado`}>
                  <div className="relative">
                    <Illustration name="gift-box" className="h-16 w-16 grayscale-[60%]" />
                    <Lock className="absolute bottom-0 right-0 h-5 w-5 rounded-full bg-paper p-0.5 text-plum" aria-hidden />
                  </div>
                  <div>
                    <p className="font-serif text-xl text-plum">Regalo #{slot.number}</p>
                    <p className="text-sm text-plum-soft">Todavía guardado. Sigue la aventura para descubrirlo.</p>
                  </div>
                </div>
              )}
              {slot.status === 'UNLOCKED' &&
                (opening === slot.giftId ? (
                  <GiftReveal giftId={slot.giftId} onContinue={() => setOpening(null)} />
                ) : (
                  <button type="button" onClick={() => setOpening(slot.giftId)} className="card flex w-full items-center gap-4 p-4 text-left ring-2 ring-gold">
                    <span className="animate-wiggle inline-block">
                      <Illustration name="gift-box" className="h-16 w-16" />
                    </span>
                    <div>
                      <p className="font-serif text-xl text-plum">Regalo #{slot.number}</p>
                      <p className="text-sm font-semibold text-gold-deep">¡Desbloqueado! Tócalo para abrirlo.</p>
                    </div>
                  </button>
                ))}
              {slot.status === 'RECEIVED' && (
                <article className="card flex gap-4 p-4">
                  <ArtOrPhoto imageUrl={g.imageUrl} illustration={g.illustration} alt={g.name} className="h-20 w-20 shrink-0" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold uppercase tracking-wider text-rose">
                      Regalo #{slot.number}
                      {slot.deliveryOrder && ` · entregado ${slot.deliveryOrder}º`}
                      {slot.receivedAt && ` · ${fmt.format(new Date(slot.receivedAt))}`}
                    </p>
                    <h2 className="text-xl text-plum">{g.name}</h2>
                    <p className="font-serif italic text-plum-soft">«{g.message}»</p>
                    <p className="mt-1 text-xs text-plum-soft">{g.activityId ? activityLabels[g.activityId] : g.conditionLabel}</p>
                    {homeActivity && <span className="sr-only">{activityLabels[homeActivity]}</span>}
                  </div>
                </article>
              )}
            </motion.li>
          )
        })}
      </ul>
      {state.started && (
        <Link to="/cumpleanera" className="text-center font-semibold text-rose-deep underline">
          Volver a la aventura
        </Link>
      )}
    </div>
  )
}
