import { useState } from 'react'
import { motion } from 'motion/react'
import type { AdventureState, OutdoorOptionId } from '../../types/adventure'
import { messages, fillTemplate } from '../../config/messages'
import { outdoorOptions } from '../../config/activities'
import { isDoneStatus } from '../../domain/adventureRules'
import { canRevealNewCard, enabledOutdoorCount, outdoorOption, revealCost, visibleDeck, wildcardsAvailable } from '../../domain/adventureSelectors'
import { useAction } from '../../hooks/useAdventure'
import { useLocalStep } from '../../hooks/useLocalStep'
import { Button } from '../common/Button'
import { ConfirmationDialog } from '../common/ConfirmationDialog'
import { Notice } from '../common/States'
import { celebrate } from '../common/celebrate'
import { ArtOrPhoto, Illustration } from '../illustrations/Illustration'
import { ChapterShell, DetailsBlock, ErrorLine, FlipCard, Paragraphs, PhotoPrompt, WildcardCounter } from '../adventure/pieces'
import { MysteryCardFace } from '../mystery/MysteryCardFace'
import { outdoorCardLooks } from '../../config/mysteryCards'
import { ChapterDone } from './ChapterDone'

function wildcardPhrase(n: number) {
  if (n <= 0) return 'el destino como única guía'
  return n === 1 ? 'una oportunidad adicional' : `${n === 2 ? 'dos' : n} oportunidades adicionales`
}

function OptionDetails({ state, id }: { state: AdventureState; id: OutdoorOptionId }) {
  const o = outdoorOption(state, id)
  return (
    <div className="flex flex-col items-center gap-2 text-center">
      <ArtOrPhoto imageUrl={o.imageUrl} illustration={o.illustration} alt={o.name} className="h-28 w-28" />
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">{o.creativeName}</p>
      <h2 className="text-2xl text-plum text-balance">{o.name}</h2>
      <p className="text-plum-soft text-balance">{o.description}</p>
      <div className="w-full">
        <DetailsBlock venue={o.venue} address={o.address} mapsUrl={o.mapsUrl} duration={o.durationMinutes} />
      </div>
    </div>
  )
}

/** Capítulo 4: cartas misteriosas + comodines exteriores. */
export function RandomChapter({ state }: { state: AdventureState }) {
  const { run, pending, error } = useAction()
  const [photoStep, setPhotoStep] = useLocalStep<'show'>('photos:outdoor')
  const [confirmReveal, setConfirmReveal] = useState<number | null>(null)
  const [confirmAccept, setConfirmAccept] = useState<OutdoorOptionId | null>(null)
  const [pickMode, setPickMode] = useState(false)
  const o = state.outdoor
  const chapterDone = isDoneStatus(state.chapters.outdoor.status)
  const available = wildcardsAvailable(state, 'outdoor')
  const deck = visibleDeck(state)
  const cost = revealCost(state)
  const selected = o.selected && !state.disabledActivities.includes(o.selected) ? o.selected : null

  if (photoStep === 'show') {
    return (
      <ChapterShell chapterId="outdoor">
        <PhotoPrompt chapterId="outdoor" activityId="outdoor" onFinish={() => setPhotoStep(null)} />
      </ChapterShell>
    )
  }

  if (chapterDone) {
    return (
      <ChapterShell chapterId="outdoor">
        <ChapterDone chapterId="outdoor" activityId="outdoor">
          {o.selected && <p className="font-serif text-lg italic text-plum-soft">El destino eligió: {outdoorOptions[o.selected].name}</p>}
        </ChapterDone>
      </ChapterShell>
    )
  }

  if (o.confirmed && o.selected) {
    const disabled = state.disabledActivities.includes(o.selected)
    return (
      <ChapterShell chapterId="outdoor">
        <div className="card p-6">
          <p className="mb-3 text-center text-xs font-semibold uppercase tracking-[0.2em] text-sage-deep">Nuestra aventura de hoy</p>
          <OptionDetails state={state} id={o.selected} />
        </div>
        {disabled ? (
          <Notice tone="warn">{messages.outdoor.disabledSelected}</Notice>
        ) : (
          <Button
            size="lg"
            variant="gold"
            block
            loading={pending}
            disabled={state.activities.outdoor.status !== 'IN_PROGRESS'}
            onClick={async () => {
              const res = await run({ type: 'COMPLETE_ACTIVITY', activityId: 'outdoor' })
              if (res.ok) {
                celebrate('big')
                setPhotoStep('show')
              }
            }}
          >
            {messages.outdoor.finishButton}
          </Button>
        )}
        <ErrorLine message={error} />
      </ChapterShell>
    )
  }

  const enabledCount = enabledOutdoorCount(state)
  const nothingRevealed = o.revealed.length === 0

  function onCardTap(index: number, optionId: OutdoorOptionId, revealed: boolean, disabled: boolean) {
    if (pending || disabled) return
    if (revealed) {
      if (o.selected !== optionId) void run({ type: 'SELECT_REVEALED_OPTION', optionId })
      return
    }
    if (cost === 0) {
      void run({ type: 'REVEAL_RANDOM_CARD', index }).then((r) => r.ok && celebrate('small'))
      return
    }
    if (available > 0) setConfirmReveal(index)
  }

  return (
    <ChapterShell chapterId="outdoor">
      {nothingRevealed ? (
        <Paragraphs
          className="font-serif text-lg leading-relaxed text-plum"
          lines={messages.outdoor.intro.map((l) =>
            fillTemplate(l, { count: enabledCount === 5 ? 'Cinco' : enabledCount, wildcards: wildcardPhrase(available) }),
          )}
        />
      ) : (
        <p className="font-serif text-lg text-plum">
          {pickMode ? 'Elige una carta nueva…' : 'Puedes aceptar el plan, volver a una carta descubierta o usar un comodín.'}
        </p>
      )}
      <div className="flex justify-center">
        <WildcardCounter available={available} total={o.wildcards.granted} />
      </div>

      {deck.filter((c) => !c.disabled).length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-6 text-center">
          <Illustration name="cards" className="h-24 w-24" />
          <p className="text-plum">{messages.outdoor.noOptions}</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3" aria-label="Cartas misteriosas">
          {deck.map((card, i) => {
            const opt = outdoorOptions[card.optionId]
            const isSel = selected === card.optionId
            const canTap = !card.disabled && (card.revealed || cost === 0 || available > 0)
            return (
              <motion.li key={card.optionId} initial={{ opacity: 0, y: 20, rotate: (i % 2 ? 3 : -3) }} animate={{ opacity: 1, y: 0, rotate: 0 }} transition={{ delay: i * 0.07 }}>
                <button
                  type="button"
                  onClick={() => onCardTap(card.index, card.optionId, card.revealed, card.disabled)}
                  disabled={!canTap || pending}
                  aria-label={card.revealed ? `Carta descubierta: ${opt.name}${card.disabled ? ' (no disponible)' : ''}` : `Carta misteriosa ${i + 1}`}
                  aria-pressed={isSel}
                  data-testid={`card-${i}`}
                  className={`block w-full rounded-[1.75rem] transition ${isSel ? 'ring-4 ring-gold' : ''} ${pickMode && !card.revealed ? 'animate-glow' : ''} disabled:cursor-not-allowed`}
                >
                  <FlipCard
                    flipped={card.revealed}
                    minHeight="min-h-48"
                    front={
                      <MysteryCardFace
                        {...outdoorCardLooks[card.index % outdoorCardLooks.length]}
                        hint={state.settings.showHintsBeforeReveal ? opt.hint : null}
                        size="sm"
                      />
                    }
                    back={
                      <div className={`card relative flex h-full flex-col items-center justify-center gap-1 p-3 text-center ${card.disabled ? 'opacity-50' : ''}`}>
                        <Illustration name={opt.illustration} className="h-20 w-20" />
                        <p className="font-serif text-base leading-tight text-plum">{opt.name}</p>
                        <p className="text-[11px] leading-tight text-plum-soft">{opt.hint}</p>
                        {card.disabled && <span className="absolute top-3 rounded-full bg-plum px-2 py-0.5 text-[10px] font-semibold text-paper">No disponible</span>}
                      </div>
                    }
                  />
                </button>
              </motion.li>
            )
          })}
        </ul>
      )}

      {selected && (
        <motion.section key={selected} className="card flex flex-col gap-4 p-5" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <OptionDetails state={state} id={selected} />
          <Button size="lg" block loading={pending && !confirmAccept} onClick={() => setConfirmAccept(selected)}>
            {messages.outdoor.acceptButton}
          </Button>
          {canRevealNewCard(state) && (
            <Button variant="secondary" block disabled={pending} onClick={() => setPickMode(true)}>
              {cost === 0 ? 'Descubrir otra carta (gratis)' : `Usar un comodín (te ${available === 1 ? 'queda 1' : `quedan ${available}`})`}
            </Button>
          )}
          {!canRevealNewCard(state) && o.revealed.length > 1 && <p className="text-center text-sm text-plum-soft">Puedes elegir cualquiera de las cartas descubiertas.</p>}
        </motion.section>
      )}

      <ErrorLine message={error} />

      <ConfirmationDialog
        open={confirmReveal !== null}
        title="¿Usar un comodín?"
        confirmLabel="Sí, descubrir esta carta"
        cancelLabel="Cancelar"
        loading={pending}
        onCancel={() => setConfirmReveal(null)}
        onConfirm={async () => {
          const index = confirmReveal
          if (index === null) return
          const res = await run({ type: 'REVEAL_RANDOM_CARD', index })
          setConfirmReveal(null)
          setPickMode(false)
          if (res.ok) celebrate('small')
        }}
      >
        Descubrirás una nueva aventura. Te {available - 1 === 1 ? 'quedará 1 comodín' : `quedarán ${Math.max(0, available - 1)} comodines`}. Siempre podrás volver a las cartas que ya descubriste.
      </ConfirmationDialog>

      <ConfirmationDialog
        open={!!confirmAccept}
        title={confirmAccept ? `¿Vamos a: ${outdoorOptions[confirmAccept].name}?` : ''}
        confirmLabel="¡Sí, este es el plan!"
        cancelLabel="Déjame pensarlo"
        loading={pending}
        onCancel={() => setConfirmAccept(null)}
        onConfirm={async () => {
          if (!confirmAccept) return
          const res = await run({ type: 'CONFIRM_OUTDOOR_SELECTION', optionId: confirmAccept })
          setConfirmAccept(null)
          if (res.ok) celebrate('big')
        }}
      >
        Una vez confirmada, esta será nuestra aventura de hoy.
      </ConfirmationDialog>
    </ChapterShell>
  )
}
