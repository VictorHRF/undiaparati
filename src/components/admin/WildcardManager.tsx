import type { AdventureState, WildcardPool } from '../../types/adventure'
import { wildcardsAvailable } from '../../domain/adventureSelectors'
import { AdminActionButton } from './adminPieces'

export function WildcardManager({ state, detailed }: { state: AdventureState; detailed?: boolean }) {
  const pools: { pool: WildcardPool; label: string }[] = [
    { pool: 'outdoor', label: 'Exteriores (cartas)' },
    { pool: 'lunch', label: 'Gastronómicos' },
  ]
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {pools.map(({ pool, label }) => {
        const w = state[pool].wildcards
        return (
          <div key={pool} className="rounded-xl bg-cream p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-plum-soft">{label}</p>
            <p className="text-2xl font-bold text-plum">
              {wildcardsAvailable(state, pool)} <span className="text-sm font-medium text-plum-soft">disponibles</span>
            </p>
            <p className="text-xs text-plum-soft">
              Otorgados {w.granted} · usados {w.used}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <AdminActionButton
                action={{ type: 'ADMIN_ADJUST_WILDCARDS', pool, grantedDelta: 1, usedDelta: 0 }}
                label="+1 comodín"
                variant="gold"
                successMessage="Comodín otorgado"
              />
              {detailed && (
                <>
                  <AdminActionButton
                    action={{ type: 'ADMIN_ADJUST_WILDCARDS', pool, grantedDelta: -1, usedDelta: 0 }}
                    label="−1 otorgado"
                    variant="secondary"
                    disabled={w.granted - 1 < w.used || w.granted === 0}
                  />
                  <AdminActionButton
                    action={{ type: 'ADMIN_ADJUST_WILDCARDS', pool, grantedDelta: 0, usedDelta: -1 }}
                    label="Devolver 1 usado"
                    variant="secondary"
                    disabled={w.used === 0}
                  />
                  <AdminActionButton
                    action={{ type: 'ADMIN_ADJUST_WILDCARDS', pool, grantedDelta: 0, usedDelta: 1 }}
                    label="Marcar 1 usado"
                    variant="ghost"
                    disabled={w.used >= w.granted}
                  />
                </>
              )}
            </div>
          </div>
        )
      })}
    </div>
  )
}
