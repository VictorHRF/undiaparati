import { useState, type ReactNode } from 'react'
import type { AdventureAction, AdventureEvent } from '../../types/adventure'
import { useAction } from '../../hooks/useAdventure'
import { activityLabels, foodOptions, homeActivities, outdoorOptions } from '../../config/activities'
import { chapterById } from '../../config/chapters'
import { gifts } from '../../config/gifts'
import { Button, type ButtonProps } from '../common/Button'
import { ConfirmationDialog } from '../common/ConfirmationDialog'
import { toast } from '../common/Toaster'

export function Panel({ title, children, actions, id }: { title: string; children: ReactNode; actions?: ReactNode; id?: string }) {
  return (
    <section id={id} className="rounded-2xl border border-blush/70 bg-paper p-4 shadow-card" aria-label={title}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="font-sans text-base font-bold text-plum">{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  )
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="rounded-xl bg-cream p-3">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-plum-soft">{label}</p>
      <p className="text-xl font-bold text-plum">{value}</p>
      {sub && <p className="text-xs text-plum-soft">{sub}</p>}
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const tones: Record<string, string> = {
    LOCKED: 'bg-blush-soft text-plum-soft',
    AVAILABLE: 'bg-gold/30 text-gold-deep',
    REVEALED: 'bg-gold/30 text-gold-deep',
    CONFIRMED: 'bg-rose/20 text-rose-deep',
    IN_PROGRESS: 'bg-rose text-paper',
    COMPLETED: 'bg-sage text-[#2f3d27]',
    SKIPPED: 'bg-blush text-plum',
    UNLOCKED: 'bg-gold text-plum',
    RECEIVED: 'bg-sage text-[#2f3d27]',
  }
  const labels: Record<string, string> = {
    LOCKED: 'Bloqueado',
    AVAILABLE: 'Disponible',
    REVEALED: 'Revelado',
    CONFIRMED: 'Confirmado',
    IN_PROGRESS: 'En curso',
    COMPLETED: 'Completado',
    SKIPPED: 'Omitido',
    UNLOCKED: 'Desbloqueado',
    RECEIVED: 'Recibido',
  }
  return <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold ${tones[status] ?? 'bg-blush'}`}>{labels[status] ?? status}</span>
}

/**
 * Botón de acción administrativa: confirma si `confirm` se define, ejecuta la
 * acción vía RPC y muestra el resultado (con el código técnico si falla).
 */
export function AdminActionButton({
  action,
  label,
  confirm,
  successMessage,
  ...buttonProps
}: Omit<ButtonProps, 'onClick'> & {
  action: AdventureAction
  label: ReactNode
  confirm?: { title: string; body?: ReactNode; tone?: 'danger' | 'default'; confirmLabel?: string }
  successMessage?: string
}) {
  const { run, pending } = useAction()
  const [open, setOpen] = useState(false)
  async function exec() {
    const res = await run(action)
    setOpen(false)
    if (res.ok) toast(successMessage ?? 'Listo', 'success')
    else toast(`${res.message ?? 'Error'}${res.code ? ` [${res.code}]` : ''}`, 'error')
  }
  return (
    <>
      <Button size="sm" {...buttonProps} loading={pending && !open} onClick={() => (confirm ? setOpen(true) : void exec())}>
        {label}
      </Button>
      {confirm && (
        <ConfirmationDialog
          open={open}
          title={confirm.title}
          tone={confirm.tone}
          confirmLabel={confirm.confirmLabel ?? 'Confirmar'}
          loading={pending}
          onConfirm={() => void exec()}
          onCancel={() => setOpen(false)}
        >
          {confirm.body}
        </ConfirmationDialog>
      )}
    </>
  )
}

// ───────────── Historial legible ─────────────
const name = (id: unknown): string => {
  const k = String(id)
  return (
    (outdoorOptions as Record<string, { name: string }>)[k]?.name ??
    (foodOptions as Record<string, { name: string }>)[k]?.name ??
    (homeActivities as Record<string, { name: string }>)[k]?.name ??
    (activityLabels as Record<string, string>)[k] ??
    (gifts as Record<string, { name: string }>)[k]?.name ??
    (chapterById as Record<string, { title: string }>)[k]?.title ??
    k
  )
}

export function describeEvent(ev: AdventureEvent): string {
  const p = ev.payload as Record<string, unknown>
  const r = (p._result ?? {}) as Record<string, unknown>
  switch (ev.eventType) {
    case 'START_ADVENTURE':
      return 'Comenzó la aventura (ramo y tarjeta recibidos)'
    case 'REVEAL_FIXED_ACTIVITY':
      return `Reveló: ${name(p.activityId)}${typeof p.cardIndex === 'number' ? ` (tarjeta ${p.cardIndex + 1})` : ''}`
    case 'DRAW_HOME_ACTIVITY':
      return `${r.round ? `Ronda ${String(r.round)}: ` : ''}tarjeta ${Number(p.cardIndex) + 1} reveló ${r.activityId ? name(r.activityId) : 'una actividad en casa'}`
    case 'SELECT_HOME_ACTIVITY':
      return `Eligió la actividad en casa: ${name(p.activityId)}`
    case 'COMPLETE_ACTIVITY':
      return `Completó: ${name(p.activityId)}`
    case 'REVEAL_RANDOM_CARD':
      return `Carta revelada: ${name(r.optionId)}${r.wildcardUsed ? ' (usó un comodín)' : ' (gratis)'}`
    case 'SELECT_REVEALED_OPTION':
      return `Volvió a ver: ${name(p.optionId)}`
    case 'CONFIRM_OUTDOOR_SELECTION':
      return `Confirmó la aventura exterior: ${name(p.optionId)}`
    case 'SELECT_FOOD':
      return `Eligió comida: ${name(p.optionId)}`
    case 'CHANGE_FOOD_SELECTION':
      return `Cambió comida de ${name(r.from)} a ${name(p.optionId)}${r.wildcardUsed ? ' (usó comodín)' : ''}`
    case 'CONFIRM_FOOD_SELECTION':
      return `Confirmó la comida: ${name(p.optionId)}`
    case 'RECEIVE_GIFT':
      return `Recibió el regalo: ${name(p.giftId)}`
    case 'ADMIN_SET_OPTION_ENABLED':
      return `Admin ${p.enabled ? 'habilitó' : 'deshabilitó'}: ${name(p.optionId)}`
    case 'ADMIN_ADJUST_WILDCARDS':
      return `Admin ajustó comodines ${p.pool === 'outdoor' ? 'exteriores' : 'gastronómicos'} (otorgados ${Number(p.grantedDelta) >= 0 ? '+' : ''}${p.grantedDelta}, usados ${Number(p.usedDelta) >= 0 ? '+' : ''}${p.usedDelta})`
    case 'ADMIN_OVERRIDE_SELECTION':
      return `Admin fijó ${p.kind === 'outdoor' ? 'aventura exterior' : 'comida'}: ${name(p.optionId)}${p.confirm ? ' (confirmada)' : ''}`
    case 'ADMIN_REOPEN_SELECTION':
      return `Admin reabrió la elección de ${p.kind === 'outdoor' ? 'aventura exterior' : 'comida'}`
    case 'ADMIN_COMPLETE_ACTIVITY':
      return `Admin completó: ${name(p.activityId)}`
    case 'ADMIN_SKIP_ACTIVITY':
      return `Admin omitió: ${name(p.activityId)}`
    case 'ADMIN_SET_CURRENT_CHAPTER':
      return `Admin movió el capítulo actual a: ${name(p.chapterId)}`
    case 'ADMIN_SKIP_CHAPTER':
      return `Admin omitió el capítulo: ${name(p.chapterId)}`
    case 'ADMIN_OVERRIDE_GIFT':
      return `Admin cambió ${name(p.giftId)} a ${String(p.status)}`
    case 'ADMIN_UPDATE_SETTINGS':
      return `Admin cambió el nivel de misterio (pistas ${p.showHintsBeforeReveal ? 'visibles' : 'ocultas'})`
    case 'ADMIN_UPDATE_ACTIVITY_DETAILS':
      return `Admin actualizó datos de: ${name(p.optionId)}`
    case 'ADMIN_RESET_PROGRESS':
      return 'Admin reinició el progreso (fotos conservadas)'
    case 'ADMIN_RESTORE_STATE':
      return 'Admin restauró un respaldo'
    case 'ADMIN_FULL_RESET':
      return `Admin hizo un reinicio completo (${p.deletedMemories ?? 0} fotos eliminadas)`
    case 'MEMORY_ADDED':
      return `Foto agregada (${name(p.chapterId)})`
    case 'MEMORY_UPDATED':
      return 'Descripción de foto actualizada'
    case 'MEMORY_DELETED':
      return 'Foto eliminada'
    default:
      return ev.eventType
  }
}

const timeFmt = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit', day: '2-digit', month: 'short' })

export function EventList({ events }: { events: AdventureEvent[] }) {
  if (!events.length) return <p className="text-sm text-plum-soft">Sin eventos todavía.</p>
  return (
    <ol className="divide-y divide-blush/50">
      {events.map((ev) => (
        <li key={ev.id} className="flex gap-3 py-2 text-sm">
          <time className="w-24 shrink-0 text-xs tabular-nums text-plum-soft" dateTime={ev.createdAt}>
            {timeFmt.format(new Date(ev.createdAt))}
          </time>
          <div className="min-w-0 flex-1">
            <p className="text-plum">{describeEvent(ev)}</p>
            <p className="text-[11px] text-plum-soft">
              {ev.source === 'admin' ? 'admin' : ev.source === 'participant' ? 'cumpleañera' : 'sistema'}
              {ev.stateVersion ? ` · v${ev.stateVersion}` : ''}
            </p>
          </div>
        </li>
      ))}
    </ol>
  )
}
