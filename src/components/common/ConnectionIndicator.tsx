import { CloudOff, Loader2, RefreshCw, Wifi, AlertTriangle } from 'lucide-react'
import type { SyncStatus } from '../../types/adventure'

const labels: Record<SyncStatus, string> = {
  loading: 'Cargando…',
  synced: 'Sincronizado',
  saving: 'Guardando cambios…',
  reconnecting: 'Reconectando…',
  offline: 'Sin conexión',
  error: 'Error de sincronización',
}

const tone: Record<SyncStatus, string> = {
  loading: 'bg-blush-soft text-plum-soft',
  synced: 'bg-sage/40 text-sage-deep',
  saving: 'bg-gold/30 text-gold-deep',
  reconnecting: 'bg-gold/30 text-gold-deep',
  offline: 'bg-blush text-plum',
  error: 'bg-[#f3d0cc] text-[#8a3a33]',
}

function Icon({ status }: { status: SyncStatus }) {
  const cls = 'h-3.5 w-3.5'
  if (status === 'saving' || status === 'loading') return <Loader2 className={`${cls} animate-spin`} aria-hidden />
  if (status === 'reconnecting') return <RefreshCw className={`${cls} animate-spin`} aria-hidden />
  if (status === 'offline') return <CloudOff className={cls} aria-hidden />
  if (status === 'error') return <AlertTriangle className={cls} aria-hidden />
  return <Wifi className={cls} aria-hidden />
}

/** Discreto para la cumpleañera (`compact`), detallado para el administrador. */
export function ConnectionIndicator({ status, compact, onRetry }: { status: SyncStatus; compact?: boolean; onRetry?: () => void }) {
  if (compact && status === 'synced') {
    return <span className="inline-block h-2 w-2 rounded-full bg-sage-deep/70" role="status" aria-label="Sincronizado" title="Sincronizado" />
  }
  return (
    <button
      type="button"
      onClick={onRetry}
      role="status"
      aria-live="polite"
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${tone[status]}`}
    >
      <Icon status={status} />
      <span className={compact ? 'sr-only sm:not-sr-only' : ''}>{labels[status]}</span>
    </button>
  )
}

export const syncLabels = labels
