import { useState } from 'react'
import { motion } from 'motion/react'
import { FOOD_OPTION_IDS, type AdventureState, type FoodOptionId } from '../../types/adventure'
import { messages } from '../../config/messages'
import { foodOptions } from '../../config/activities'
import { isDoneStatus } from '../../domain/adventureRules'
import { canChangeFood, foodOption, wildcardsAvailable } from '../../domain/adventureSelectors'
import { useAction } from '../../hooks/useAdventure'
import { useLocalStep } from '../../hooks/useLocalStep'
import { Button } from '../common/Button'
import { ConfirmationDialog } from '../common/ConfirmationDialog'
import { Notice } from '../common/States'
import { celebrate } from '../common/celebrate'
import { ArtOrPhoto, Illustration } from '../illustrations/Illustration'
import { ChapterShell, DetailsBlock, ErrorLine, FlipCard, Paragraphs, PhotoPrompt, WildcardCounter } from '../adventure/pieces'
import { ChapterDone } from './ChapterDone'

/** Capítulo 5: ella decide la comida; un comodín permite cambiar una vez. */
export function ChoiceChapter({ state }: { state: AdventureState }) {
  const { run, pending, error } = useAction()
  const [photoStep, setPhotoStep] = useLocalStep<'show'>('photos:lunch')
  const [changeMode, setChangeMode] = useState(false)
  const [confirmChange, setConfirmChange] = useState<FoodOptionId | null>(null)
  const [confirmFinal, setConfirmFinal] = useState(false)
  const l = state.lunch
  const available = wildcardsAvailable(state, 'lunch')
  const selected = l.selected
  const selectedDisabled = !!selected && state.disabledFoodOptions.includes(selected)

  if (photoStep === 'show') {
    return (
      <ChapterShell chapterId="lunch">
        <PhotoPrompt chapterId="lunch" activityId="lunch" onFinish={() => setPhotoStep(null)} />
      </ChapterShell>
    )
  }

  if (isDoneStatus(state.chapters.lunch.status)) {
    return (
      <ChapterShell chapterId="lunch">
        <ChapterDone chapterId="lunch" activityId="lunch">
          {selected && <p className="font-serif text-lg italic text-plum-soft">Hoy se nos antojó: {foodOptions[selected].name}</p>}
        </ChapterDone>
      </ChapterShell>
    )
  }

  if (l.confirmed && selected) {
    const o = foodOption(state, selected)
    return (
      <ChapterShell chapterId="lunch">
        <div className="card flex flex-col items-center gap-3 p-6 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sage-deep">Hoy comemos</p>
          <ArtOrPhoto imageUrl={o.imageUrl} illustration={o.illustration} alt={o.name} className="h-32 w-32" />
          <h2 className="text-2xl text-plum">{o.name}</h2>
          <p className="text-plum-soft">{o.description}</p>
          <div className="w-full">
            <DetailsBlock venue={o.venue} address={o.address} mapsUrl={o.mapsUrl} duration={null} />
          </div>
        </div>
        {selectedDisabled && <Notice tone="warn">Hubo un cambio de planes con esta opción; tu guía de hoy lo resolverá.</Notice>}
        <Button
          size="lg"
          variant="gold"
          block
          loading={pending}
          disabled={state.activities.lunch.status !== 'IN_PROGRESS'}
          onClick={async () => {
            const res = await run({ type: 'COMPLETE_ACTIVITY', activityId: 'lunch' })
            if (res.ok) {
              celebrate('big')
              setPhotoStep('show')
            }
          }}
        >
          {messages.lunch.finishButton}
        </Button>
        <ErrorLine message={error} />
      </ChapterShell>
    )
  }

  const options = FOOD_OPTION_IDS.filter((id) => !state.disabledFoodOptions.includes(id) || id === selected)

  function onTap(id: FoodOptionId) {
    if (pending || id === selected || state.disabledFoodOptions.includes(id)) return
    if (!selected || selectedDisabled) {
      void run({ type: 'SELECT_FOOD', optionId: id }).then((r) => r.ok && celebrate('small'))
      return
    }
    if (changeMode && available > 0) setConfirmChange(id)
  }

  return (
    <ChapterShell chapterId="lunch">
      <Paragraphs className="font-serif text-lg leading-relaxed text-plum" lines={messages.lunch.intro} />
      <div className="flex justify-center">
        <WildcardCounter available={available} total={l.wildcards.granted} label="Comodín" />
      </div>
      {selectedDisabled && <Notice tone="warn">{messages.lunch.disabledSelected}</Notice>}
      {changeMode && <p className="text-center font-medium text-rose-deep">Toca la opción a la que quieres cambiar.</p>}
      {options.length === 0 ? (
        <div className="card flex flex-col items-center gap-3 p-6 text-center">
          <Illustration name="plate" className="h-24 w-24" />
          <p className="text-plum">Estamos acomodando las opciones de comida. Espera un momento.</p>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-3">
          {options.map((id, i) => {
            const o = foodOptions[id]
            const isSel = id === selected
            return (
              <motion.li key={id} initial={{ opacity: 0, scale: 0.92 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: i * 0.06 }}>
                <button
                  type="button"
                  onClick={() => onTap(id)}
                  disabled={pending || (!!selected && !selectedDisabled && !changeMode && !isSel)}
                  aria-pressed={isSel}
                  aria-label={isSel ? `Elegida: ${o.name}` : `${o.creativeName}. ${o.hint}`}
                  className={`block w-full rounded-[1.75rem] transition ${isSel ? 'ring-4 ring-gold' : ''} ${changeMode && !isSel ? 'animate-glow' : ''} disabled:opacity-70`}
                >
                  <FlipCard
                    flipped={isSel}
                    minHeight="min-h-52"
                    front={
                      <div className="card flex h-full flex-col items-center justify-center gap-2 p-3 text-center">
                        <Illustration name={o.illustration} className="h-20 w-20" />
                        <p className="font-serif text-base leading-tight text-plum">{o.creativeName}</p>
                        <p className="text-[11px] leading-tight text-plum-soft">{o.hint}</p>
                      </div>
                    }
                    back={
                      <div className="flex h-full flex-col items-center justify-center gap-2 rounded-[1.75rem] bg-gradient-to-br from-blush to-paper p-3 text-center shadow-lift">
                        <Illustration name={o.illustration} className="h-20 w-20" backdrop={false} />
                        <p className="text-[11px] font-semibold uppercase tracking-widest text-rose">¡Elegiste!</p>
                        <p className="font-serif text-xl text-plum">{o.name}</p>
                      </div>
                    }
                  />
                </button>
              </motion.li>
            )
          })}
        </ul>
      )}

      {selected && !selectedDisabled && (
        <div className="flex flex-col gap-2">
          <Button size="lg" block loading={pending && confirmFinal} onClick={() => setConfirmFinal(true)}>
            {messages.lunch.confirmButton}
          </Button>
          {canChangeFood(state) && !changeMode && (
            <Button variant="secondary" block disabled={pending} onClick={() => setChangeMode(true)}>
              Cambiar de opción (usar comodín)
            </Button>
          )}
          {changeMode && (
            <Button variant="ghost" block onClick={() => setChangeMode(false)}>
              Mejor me quedo con {foodOptions[selected].name}
            </Button>
          )}
        </div>
      )}
      <ErrorLine message={error} />

      <ConfirmationDialog
        open={!!confirmChange}
        title={confirmChange ? `¿Cambiar a ${foodOptions[confirmChange].name}?` : ''}
        confirmLabel="Sí, usar mi comodín"
        cancelLabel="Cancelar"
        loading={pending}
        onCancel={() => setConfirmChange(null)}
        onConfirm={async () => {
          if (!confirmChange) return
          const res = await run({ type: 'CHANGE_FOOD_SELECTION', optionId: confirmChange })
          setConfirmChange(null)
          setChangeMode(false)
          if (res.ok) celebrate('small')
        }}
      >
        Usarás tu comodín gastronómico y la nueva opción reemplazará a {selected ? foodOptions[selected].name : 'la anterior'}.
      </ConfirmationDialog>

      <ConfirmationDialog
        open={confirmFinal}
        title={selected ? `¿Confirmamos ${foodOptions[selected].name}?` : ''}
        confirmLabel="¡Sí, a comer!"
        cancelLabel="Todavía no"
        loading={pending}
        onCancel={() => setConfirmFinal(false)}
        onConfirm={async () => {
          if (!selected) return
          const res = await run({ type: 'CONFIRM_FOOD_SELECTION', optionId: selected })
          setConfirmFinal(false)
          if (res.ok) celebrate('big')
        }}
      >
        Después de confirmar ya no se podrá cambiar.
      </ConfirmationDialog>
    </ChapterShell>
  )
}
