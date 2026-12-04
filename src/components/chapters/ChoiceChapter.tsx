import { useRef, useState } from 'react'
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
import { celebrate, celebrateAfterReveal } from '../common/celebrate'
import { ArtOrPhoto, Illustration } from '../illustrations/Illustration'
import { ChapterShell, DetailsBlock, ErrorLine, Paragraphs, PhotoPrompt, WildcardCounter } from '../adventure/pieces'
import { MysteryCardSelector } from '../mystery/MysteryCardSelector'
import { foodCardLooks } from '../../config/mysteryCards'
import { ChapterDone } from './ChapterDone'

/**
 * Capítulo 5 (HINT_BASED): cada tarjeta es una opción real que solo muestra su
 * nombre misterioso y su pista; al elegirla se revela. Un comodín permite cambiar.
 */
export function ChoiceChapter({ state }: { state: AdventureState }) {
  const { run, pending, error } = useAction()
  const [photoStep, setPhotoStep] = useLocalStep<'show'>('photos:lunch')
  /** Opción vigente al entrar en «cambiar con comodín» (null = no se está cambiando). */
  const [changingFrom, setChangingFrom] = useState<FoodOptionId | null>(null)
  const [confirmChange, setConfirmChange] = useState<FoodOptionId | null>(null)
  const pendingChange = useRef<((ok: boolean) => void) | null>(null)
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

  // Índices estables sobre FOOD_OPTION_IDS: cada tarjeta conserva su opción y su pista.
  const cards = FOOD_OPTION_IDS.map((id) => ({ title: foodOptions[id].creativeName, hint: foodOptions[id].hint, ...foodCardLooks[id] }))
  const hidden = FOOD_OPTION_IDS.flatMap((id, i) => (state.disabledFoodOptions.includes(id) ? [i] : []))
  const enabledCount = FOOD_OPTION_IDS.length - hidden.length
  const revealed = !!selected && !selectedDisabled && selected !== changingFrom
  const selectedIndex = selected ? FOOD_OPTION_IDS.indexOf(selected) : null
  const currentIndex = changingFrom ? FOOD_OPTION_IDS.indexOf(changingFrom) : -1

  async function onSelect(index: number): Promise<boolean> {
    const id = FOOD_OPTION_IDS[index]
    if (changingFrom && !selectedDisabled) {
      // Cambio con comodín: primero se confirma; cancelar no consume nada.
      return new Promise<boolean>((resolve) => {
        pendingChange.current = resolve
        setConfirmChange(id)
      })
    }
    const res = await run({ type: 'SELECT_FOOD', optionId: id })
    if (res.ok) celebrateAfterReveal('small')
    return res.ok
  }

  function settleChange(ok: boolean) {
    pendingChange.current?.(ok)
    pendingChange.current = null
  }

  const shown = selected ? foodOption(state, selected) : null

  return (
    <ChapterShell chapterId="lunch">
      <Paragraphs className="font-serif text-lg leading-relaxed text-plum" lines={messages.lunch.intro} />
      <div className="flex justify-center">
        <WildcardCounter available={available} total={l.wildcards.granted} label="Comodín" />
      </div>
      {selectedDisabled && <Notice tone="warn">{messages.lunch.disabledSelected}</Notice>}
      {!revealed && enabledCount > 0 && (
        <p className="text-center text-sm font-medium text-rose-deep">{changingFrom ? messages.lunch.changeHint : messages.lunch.pickHint}</p>
      )}
      {enabledCount === 0 && !revealed ? (
        <div className="card flex flex-col items-center gap-3 p-6 text-center">
          <Illustration name="plate" className="h-24 w-24" />
          <p className="text-plum">Estamos acomodando las opciones de comida. Espera un momento.</p>
        </div>
      ) : (
        <MysteryCardSelector
          kind="HINT_BASED"
          cards={cards}
          columns={2}
          revealed={revealed}
          selectedIndex={selectedIndex}
          hiddenIndexes={hidden}
          disabledIndexes={currentIndex >= 0 ? [currentIndex] : []}
          pending={pending}
          testIdPrefix="lunch-card"
          ariaLabel="Opciones misteriosas de comida"
          onSelect={onSelect}
          reveal={
            shown && (
              <div className="card flex h-full flex-col items-center justify-center gap-3 p-6 text-center">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">{shown.creativeName}</p>
                <ArtOrPhoto imageUrl={shown.imageUrl} illustration={shown.illustration} alt={shown.name} className="h-32 w-32" />
                <h2 className="text-2xl text-plum">{shown.name}</h2>
                <p className="text-plum-soft text-balance">{shown.description}</p>
                <div className="w-full">
                  <DetailsBlock venue={shown.venue} address={shown.address} mapsUrl={shown.mapsUrl} duration={null} />
                </div>
              </div>
            )
          }
        />
      )}

      {revealed && selected && (
        <div className="flex flex-col gap-2">
          <Button size="lg" block loading={pending && confirmFinal} onClick={() => setConfirmFinal(true)}>
            {messages.lunch.confirmButton}
          </Button>
          {canChangeFood(state) && enabledCount > 1 && (
            <Button variant="secondary" block disabled={pending} onClick={() => setChangingFrom(selected)}>
              Cambiar de opción (usar comodín)
            </Button>
          )}
        </div>
      )}
      {changingFrom && !revealed && selected && (
        <Button variant="ghost" block disabled={pending || !!confirmChange} onClick={() => setChangingFrom(null)}>
          Mejor me quedo con {foodOptions[selected].name}
        </Button>
      )}
      <ErrorLine message={error} />

      <ConfirmationDialog
        open={!!confirmChange}
        title={confirmChange ? `¿Cambiar a «${foodOptions[confirmChange].creativeName}»?` : ''}
        confirmLabel="Sí, usar mi comodín"
        cancelLabel="Cancelar"
        loading={pending}
        onCancel={() => {
          setConfirmChange(null)
          settleChange(false)
        }}
        onConfirm={async () => {
          if (!confirmChange) return
          const res = await run({ type: 'CHANGE_FOOD_SELECTION', optionId: confirmChange })
          setConfirmChange(null)
          settleChange(res.ok)
          if (res.ok) {
            setChangingFrom(null)
            celebrateAfterReveal('small')
          }
        }}
      >
        Usarás tu comodín gastronómico. Descubrirás qué se esconde detrás de esta tarjeta y reemplazará a {selected ? foodOptions[selected].name : 'la anterior'}.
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
