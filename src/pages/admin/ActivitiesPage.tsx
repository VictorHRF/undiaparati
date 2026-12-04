import { useState } from 'react'
import { useAdventure, useAction } from '../../hooks/useAdventure'
import { chapters, itinerary } from '../../config/chapters'
import { activityLabels, foodOptions, homeActivities, outdoorOptions } from '../../config/activities'
import { gifts } from '../../config/gifts'
import { FOOD_OPTION_IDS, HOME_ACTIVITY_IDS, OUTDOOR_OPTION_IDS, type ActivityId, type AdventureState, type OptionId, type OptionKind } from '../../types/adventure'
import { HOME_GIFTS, isDoneStatus } from '../../domain/adventureRules'
import { activityDisplayName, fixedCardTitle, homeRoundsView, resolveOption } from '../../domain/adventureSelectors'
import { LoadingScreen, Notice } from '../../components/common/States'
import { Button } from '../../components/common/Button'
import { toast } from '../../components/common/Toaster'
import { AdminActionButton, Panel, StatusBadge } from '../../components/admin/adminPieces'

function ActivityControls({ state, id }: { state: AdventureState; id: ActivityId }) {
  const st = state.activities[id].status
  if (isDoneStatus(st) || !state.started) return null
  return (
    <div className="flex flex-wrap gap-1.5">
      <AdminActionButton
        action={{ type: 'ADMIN_COMPLETE_ACTIVITY', activityId: id }}
        label="Completar"
        variant="secondary"
        confirm={{ title: `¿Completar «${activityLabels[id]}» manualmente?`, body: 'Se aplicarán sus efectos (regalo de casa, siguiente capítulo).' }}
      />
      <AdminActionButton
        action={{ type: 'ADMIN_SKIP_ACTIVITY', activityId: id }}
        label="Omitir"
        variant="ghost"
        confirm={{ title: `¿Omitir «${activityLabels[id]}»?`, body: 'Se marcará como omitida. Un regalo asociado NO se desbloquea automáticamente.' }}
      />
    </div>
  )
}

const timeFmt = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit' })

/** Solo lectura: lo que eligió y descubrió con las tarjetas misteriosas. */
function MysteryCardsPanel({ state }: { state: AdventureState }) {
  const home = homeRoundsView(state)
  const lunchSel = state.lunch.selected
  return (
    <Panel title="Tarjetas misteriosas">
      <dl className="grid gap-2 text-sm">
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="font-semibold text-plum">Desayuno</dt>
          <dd className="text-plum-soft">{fixedCardTitle(state, 'breakfast') ? `«${fixedCardTitle(state, 'breakfast')}» → chilaquiles` : 'Sin elegir'}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="font-semibold text-plum">Postre</dt>
          <dd className="text-plum-soft">{fixedCardTitle(state, 'dessert') ? `«${fixedCardTitle(state, 'dessert')}» → helado` : 'Sin elegir'}</dd>
        </div>
        <div className="flex flex-wrap justify-between gap-2">
          <dt className="font-semibold text-plum">Comida</dt>
          <dd className="text-plum-soft">
            {lunchSel ? `«${foodOptions[lunchSel].creativeName}» → ${foodOptions[lunchSel].name}${state.lunch.confirmed ? ' (confirmada)' : ''}` : 'Sin elegir'}
            {state.lunch.history.length > 1 && ` · historial: ${state.lunch.history.map((f) => foodOptions[f].name).join(' → ')}`}
          </dd>
        </div>
      </dl>
      <div className="mt-3 border-t border-blush/40 pt-3">
        <p className="text-sm font-semibold text-plum">
          Actividades en casa · {home.currentRound ? `ronda actual ${home.currentRound} de 3` : 'capítulo terminado'}
        </p>
        <p className="text-xs text-plum-soft">
          En curso: {home.current ? homeActivities[home.current].name : 'ninguna'} · Pendientes:{' '}
          {home.pending.length ? home.pending.map((a) => homeActivities[a].name).join(', ') : 'ninguna'}
        </p>
        {home.rounds.length === 0 ? (
          <p className="mt-2 text-xs text-plum-soft">Todavía no se ha elegido ninguna tarjeta.</p>
        ) : (
          <ol className="mt-2 grid gap-1.5">
            {home.rounds.map((r, i) => (
              <li key={`${r.round}-${i}`} className="rounded-lg bg-cream px-3 py-2 text-sm text-plum">
                <strong>Ronda {r.round}</strong>: tarjeta {r.cardIndex + 1} «{r.cardTitle}» → {homeActivities[r.activityId].name} <StatusBadge status={r.status} />
                <span className="block text-xs text-plum-soft">
                  Regalo: {gifts[r.giftId].name} ({r.giftStatus === 'RECEIVED' ? 'entregado' : r.giftStatus === 'UNLOCKED' ? 'desbloqueado' : 'bloqueado'})
                  {r.revealedAt && ` · revelada ${timeFmt.format(new Date(r.revealedAt))}`}
                </span>
              </li>
            ))}
          </ol>
        )}
        <p className="mt-2 text-xs text-plum-soft">El servidor sortea la actividad entre las pendientes al elegir cada tarjeta. «Completar» y «Omitir» siguen funcionando en el panel de capítulos.</p>
      </div>
    </Panel>
  )
}

function OptionRow({ state, kind, id }: { state: AdventureState; kind: OptionKind; id: OptionId }) {
  const base = kind === 'outdoor' ? outdoorOptions[id as keyof typeof outdoorOptions] : foodOptions[id as keyof typeof foodOptions]
  const o = resolveOption(state, base as never) as ReturnType<typeof resolveOption>
  const choice = kind === 'outdoor' ? state.outdoor : state.lunch
  const slot = kind === 'outdoor' ? 'outdoor' : 'lunch'
  const isSelected = choice.selected === id
  const revealed = kind === 'outdoor' ? state.outdoor.revealed.includes(id as never) : state.lunch.history.includes(id as never)
  const chapterLocked = state.chapters[slot].status === 'LOCKED'
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState({ venue: o.venue ?? '', address: o.address ?? '', mapsUrl: o.mapsUrl ?? '', notes: o.notes ?? '' })
  const { run, pending } = useAction()

  return (
    <li className="rounded-xl border border-blush/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-semibold text-plum">
            {o.name} {isSelected && <span className="ml-1 rounded bg-gold/40 px-1.5 text-xs">{choice.confirmed ? 'CONFIRMADA' : 'seleccionada'}</span>}
          </p>
          <p className="text-xs text-plum-soft">
            {o.disabled ? '⛔ Deshabilitada' : '✅ Habilitada'}
            {revealed && (kind === 'outdoor' ? ' · revelada' : ' · elegida antes')}
            {kind === 'outdoor' && state.outdoor.deck.length > 0 && ` · carta #${state.outdoor.deck.indexOf(id as never) + 1}`}
          </p>
          {(o.venue || o.address) && <p className="text-xs text-plum-soft">{[o.venue, o.address].filter(Boolean).join(' · ')}</p>}
          {o.notes && <p className="text-xs italic text-plum-soft">Nota: {o.notes}</p>}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <AdminActionButton
            action={{ type: 'ADMIN_SET_OPTION_ENABLED', kind, optionId: id, enabled: o.disabled }}
            label={o.disabled ? 'Habilitar' : 'Deshabilitar'}
            variant={o.disabled ? 'gold' : 'secondary'}
            confirm={
              !o.disabled && isSelected && choice.confirmed
                ? { title: `¿Deshabilitar ${o.name}?`, body: 'Es la opción CONFIRMADA. No se sustituirá automáticamente: después usa «Reabrir elección» o fija otra opción.', tone: 'danger' }
                : undefined
            }
            successMessage={o.disabled ? 'Opción habilitada' : 'Opción deshabilitada'}
          />
          {!o.disabled && !chapterLocked && state.started && !(isSelected && choice.confirmed) && (
            <AdminActionButton
              action={{ type: 'ADMIN_OVERRIDE_SELECTION', kind, optionId: id, confirm: true }}
              label="Fijar y confirmar"
              variant="ghost"
              confirm={{
                title: `¿Fijar ${o.name} como elección confirmada?`,
                body: choice.confirmed ? 'Esto CAMBIA una elección ya confirmada. No consume comodines.' : 'Quedará confirmada y en curso. No consume comodines.',
                tone: choice.confirmed ? 'danger' : 'default',
              }}
            />
          )}
          <Button size="sm" variant="ghost" onClick={() => setEditing((e) => !e)}>
            Datos
          </Button>
        </div>
      </div>
      {editing && (
        <form
          className="mt-3 grid gap-2"
          onSubmit={async (e) => {
            e.preventDefault()
            const res = await run({ type: 'ADMIN_UPDATE_ACTIVITY_DETAILS', optionId: id, details: form })
            if (res.ok) {
              toast('Datos guardados', 'success')
              setEditing(false)
            } else toast(`${res.message} [${res.code}]`, 'error')
          }}
        >
          {(['venue', 'address', 'mapsUrl', 'notes'] as const).map((k) => (
            <label key={k} className="grid gap-1 text-xs font-semibold text-plum-soft">
              {{ venue: 'Establecimiento', address: 'Dirección', mapsUrl: 'Enlace de mapa (https://…)', notes: 'Observaciones (solo admin)' }[k]}
              <input
                value={form[k]}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                className="min-h-10 rounded-lg border border-blush bg-cream px-3 text-sm font-normal text-plum"
                maxLength={k === 'notes' ? 1000 : 300}
                inputMode={k === 'mapsUrl' ? 'url' : undefined}
              />
            </label>
          ))}
          <Button type="submit" size="sm" loading={pending}>
            Guardar datos
          </Button>
        </form>
      )}
    </li>
  )
}

export function ActivitiesPage() {
  const { state } = useAdventure()
  if (!state) return <LoadingScreen />
  const started = state.started

  return (
    <div className="flex flex-col gap-4">
      {!started && <Notice tone="info">La aventura todavía no comienza. Las acciones de progreso se habilitan cuando Yani pulse «Comenzar nuestra aventura».</Notice>}

      <Panel title="Itinerario completo">
        <ol className="divide-y divide-blush/50">
          {itinerary.map((it) => {
            const ch = it.chapterId ? state.chapters[it.chapterId] : null
            return (
              <li key={it.time + it.label} className="flex items-start gap-3 py-2 text-sm">
                <span className="w-12 shrink-0 font-bold tabular-nums text-rose-deep">{it.time}</span>
                <span className="flex-1 text-plum">{it.label}</span>
                {ch && <StatusBadge status={ch.status} />}
              </li>
            )
          })}
        </ol>
        <p className="mt-2 text-xs text-plum-soft">Los horarios son referencia: nada se desbloquea por hora.</p>
      </Panel>

      <Panel title="Capítulos">
        <ul className="grid gap-2">
          {chapters.map((ch) => {
            const st = state.chapters[ch.id].status
            const isCurrent = state.currentChapterId === ch.id
            return (
              <li key={ch.id} className={`rounded-xl border p-3 ${isCurrent ? 'border-rose bg-blush-soft/50' : 'border-blush/60'}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-plum">
                      {ch.number}. {ch.title} {isCurrent && <span className="text-xs text-rose-deep">(actual)</span>}
                    </p>
                    <p className="text-xs text-plum-soft">
                      {ch.time} · <StatusBadge status={st} />
                    </p>
                  </div>
                  {started && !isDoneStatus(st) && (
                    <div className="flex flex-wrap gap-1.5">
                      {!isCurrent && (
                        <AdminActionButton
                          action={{ type: 'ADMIN_SET_CURRENT_CHAPTER', chapterId: ch.id }}
                          label={st === 'LOCKED' ? 'Desbloquear y hacer actual' : 'Hacer actual'}
                          variant="secondary"
                          confirm={{ title: `¿Mover el capítulo actual a «${ch.title}»?`, body: st === 'LOCKED' ? 'Se desbloqueará de forma excepcional.' : undefined }}
                        />
                      )}
                      {ch.id !== 'welcome' && (
                        <AdminActionButton
                          action={{ type: 'ADMIN_SKIP_CHAPTER', chapterId: ch.id }}
                          label="Omitir capítulo"
                          variant="ghost"
                          confirm={{ title: `¿Omitir «${ch.title}»?`, body: 'Sus actividades pendientes quedarán omitidas y se desbloqueará el siguiente capítulo.', tone: 'danger' }}
                        />
                      )}
                    </div>
                  )}
                </div>
                {ch.activities.length > 0 && (
                  <ul className="mt-2 grid gap-1.5 border-t border-blush/40 pt-2">
                    {(ch.id === 'home' ? [...state.home.order, ...HOME_ACTIVITY_IDS.filter((a) => !state.home.order.includes(a))] : ch.activities).map((a) => (
                      <li key={a} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                        <span className="text-plum">
                          {activityDisplayName(state, a)} <StatusBadge status={state.activities[a].status} />
                          {(HOME_ACTIVITY_IDS as readonly string[]).includes(a) && (
                            <span className="ml-1 text-xs text-plum-soft">
                              → {gifts[HOME_GIFTS[a as keyof typeof HOME_GIFTS]].name} ({homeActivities[a as keyof typeof homeActivities].mysteryName})
                            </span>
                          )}
                        </span>
                        <ActivityControls state={state} id={a} />
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            )
          })}
        </ul>
        {state.home.order.length > 0 && <p className="mt-2 text-xs text-plum-soft">Orden real en casa: {state.home.order.map((a) => homeActivities[a].name).join(' → ')}</p>}
      </Panel>

      <MysteryCardsPanel state={state} />

      <Panel
        title="Aventura exterior (cartas)"
        actions={
          state.outdoor.confirmed && !isDoneStatus(state.activities.outdoor.status) ? (
            <AdminActionButton
              action={{ type: 'ADMIN_REOPEN_SELECTION', kind: 'outdoor' }}
              label="Reabrir elección"
              variant="secondary"
              confirm={{ title: '¿Reabrir la elección exterior?', body: 'Yani podrá elegir entre las cartas reveladas. Si lo revelado quedó deshabilitado, la siguiente carta será gratis.', tone: 'danger' }}
            />
          ) : undefined
        }
      >
        <div className="mb-3 flex items-center justify-between gap-2 text-sm">
          <span className="text-plum">Nivel de misterio: pistas {state.settings.showHintsBeforeReveal ? 'visibles antes de revelar' : 'ocultas hasta revelar'}</span>
          <AdminActionButton
            action={{ type: 'ADMIN_UPDATE_SETTINGS', showHintsBeforeReveal: !state.settings.showHintsBeforeReveal }}
            label={state.settings.showHintsBeforeReveal ? 'Ocultar pistas' : 'Mostrar pistas'}
            variant="ghost"
          />
        </div>
        <ul className="grid gap-2">
          {OUTDOOR_OPTION_IDS.map((id) => (
            <OptionRow key={id} state={state} kind="outdoor" id={id} />
          ))}
        </ul>
      </Panel>

      <Panel
        title="Comida"
        actions={
          state.lunch.confirmed && !isDoneStatus(state.activities.lunch.status) ? (
            <AdminActionButton
              action={{ type: 'ADMIN_REOPEN_SELECTION', kind: 'food' }}
              label="Reabrir elección"
              variant="secondary"
              confirm={{ title: '¿Reabrir la elección de comida?', body: 'Yani podrá volver a confirmar o cambiar (si tiene comodín).', tone: 'danger' }}
            />
          ) : undefined
        }
      >
        <ul className="grid gap-2">
          {FOOD_OPTION_IDS.map((id) => (
            <OptionRow key={id} state={state} kind="food" id={id} />
          ))}
        </ul>
      </Panel>
    </div>
  )
}
