import { NavLink, Outlet } from 'react-router'
import { CalendarCheck, Gift, Home, Images, Settings } from 'lucide-react'
import { useAdventure } from '../../hooks/useAdventure'
import { ConnectionIndicator } from '../common/ConnectionIndicator'
import { Toaster } from '../common/Toaster'

const timeFmt = new Intl.DateTimeFormat('es-MX', { hour: '2-digit', minute: '2-digit', second: '2-digit' })

export function AdminLayout() {
  const { status, adventure, store, lastSyncedAt, lastError, realtime } = useAdventure()
  const demo = store.backend.mode === 'demo'
  const tab = ({ isActive }: { isActive: boolean }) =>
    `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 text-[11px] font-semibold ${isActive ? 'text-rose-deep' : 'text-plum-soft'}`
  return (
    <div className="min-h-dvh bg-cream">
      <Toaster />
      <header className="pt-safe sticky top-0 z-30 border-b border-blush/60 bg-paper/95 backdrop-blur">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-2 px-4 py-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-rose">Panel del organizador</p>
            <p className="truncate font-serif text-lg text-plum">{adventure?.title ?? 'Un día para ti'}</p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <ConnectionIndicator status={status} onRetry={() => void store.refresh()} />
            <p className="text-[10px] text-plum-soft">
              Realtime: {realtime === 'connected' ? 'conectado' : realtime === 'error' ? 'error' : 'conectando'}
              {lastSyncedAt ? ` · ${timeFmt.format(lastSyncedAt)}` : ''}
            </p>
          </div>
        </div>
        {(adventure?.isTest || demo) && (
          <p className="bg-gold px-4 py-1 text-center text-xs font-bold uppercase tracking-widest text-plum">
            {demo ? 'Modo demostración local · los datos solo existen en este navegador' : 'Modo pruebas · aventura de pruebas'}
          </p>
        )}
        {lastError && status === 'error' && <p className="bg-[#f8e1de] px-4 py-1 text-center text-xs text-[#7d2f2a]">{lastError}</p>}
      </header>
      <main className="mx-auto max-w-3xl px-3 pb-32 pt-4 sm:px-4">
        <Outlet />
      </main>
      <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-blush/60 bg-paper/95 backdrop-blur" aria-label="Navegación del panel">
        <div className="mx-auto flex max-w-3xl px-2 pt-1">
          <NavLink to="/admin" end className={tab}>
            <Home className="h-5 w-5" aria-hidden /> Inicio
          </NavLink>
          <NavLink to="/admin/actividades" className={tab}>
            <CalendarCheck className="h-5 w-5" aria-hidden /> Plan
          </NavLink>
          <NavLink to="/admin/regalos" className={tab}>
            <Gift className="h-5 w-5" aria-hidden /> Regalos
          </NavLink>
          <NavLink to="/admin/recuerdos" className={tab}>
            <Images className="h-5 w-5" aria-hidden /> Fotos
          </NavLink>
          <NavLink to="/admin/configuracion" className={tab}>
            <Settings className="h-5 w-5" aria-hidden /> Ajustes
          </NavLink>
        </div>
      </nav>
    </div>
  )
}
