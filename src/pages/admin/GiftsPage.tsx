import { useAdventure } from '../../hooks/useAdventure'
import { gifts } from '../../config/gifts'
import { giftCollection } from '../../domain/adventureSelectors'
import { LoadingScreen } from '../../components/common/States'
import { AdminActionButton, Panel, StatusBadge } from '../../components/admin/adminPieces'
import type { GiftStatus } from '../../types/adventure'

const fmt = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', day: '2-digit', month: 'short' })

export function AdminGiftsPage() {
  const { state } = useAdventure()
  if (!state) return <LoadingScreen />
  return (
    <div className="flex flex-col gap-4">
      <Panel title="Regalos">
        <ul className="grid gap-2">
          {giftCollection(state).map((slot) => {
            const g = gifts[slot.giftId]
            const p = state.gifts[slot.giftId]
            const targets: GiftStatus[] = (['LOCKED', 'UNLOCKED', 'RECEIVED'] as const).filter((s) => s !== p.status)
            return (
              <li key={slot.giftId} className="rounded-xl border border-blush/60 p-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-plum">
                      #{slot.number} {g.name} <StatusBadge status={p.status} />
                    </p>
                    <p className="text-xs text-plum-soft">Condición: {g.conditionLabel}</p>
                    <p className="text-xs text-plum-soft">
                      {p.unlockedAt && `Desbloqueado ${fmt.format(new Date(p.unlockedAt))}`}
                      {p.receivedAt && ` · Recibido ${fmt.format(new Date(p.receivedAt))}`}
                      {slot.deliveryOrder && ` · Orden de entrega: ${slot.deliveryOrder}º`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {targets.map((t) => (
                      <AdminActionButton
                        key={t}
                        action={{ type: 'ADMIN_OVERRIDE_GIFT', giftId: slot.giftId, status: t }}
                        label={{ LOCKED: 'Bloquear', UNLOCKED: 'Desbloquear', RECEIVED: 'Marcar recibido' }[t]}
                        variant={t === 'RECEIVED' ? 'gold' : 'secondary'}
                        confirm={{
                          title: `¿Cambiar «${g.name}» a ${{ LOCKED: 'bloqueado', UNLOCKED: 'desbloqueado', RECEIVED: 'recibido' }[t]}?`,
                          body: 'Corrección excepcional. No se duplicará en la colección.',
                          tone: t === 'LOCKED' ? 'danger' : 'default',
                        }}
                      />
                    ))}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
        <p className="mt-3 text-xs text-plum-soft">
          Orden real de entrega: {state.receivedGiftOrder.length ? state.receivedGiftOrder.map((g) => gifts[g].name).join(' → ') : 'ninguno todavía'}
        </p>
      </Panel>
    </div>
  )
}
