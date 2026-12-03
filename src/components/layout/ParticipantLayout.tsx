import { useEffect } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router'
import { Compass, Gift, Images } from 'lucide-react'
import { useAdventure } from '../../hooks/useAdventure'
import { ConnectionIndicator } from '../common/ConnectionIndicator'
import { FloralCorner } from '../illustrations/Illustration'
import { adventureConfig } from '../../config/adventure'
import { prefs } from '../../services/localStorageService'
import { Toaster } from '../common/Toaster'

/** Navegación inferior: Aventura recuerda la última pantalla de aventura visitada. */
export function ParticipantLayout() {
  const { status, store, fromCache, pendingUploads, state } = useAdventure()
  const location = useLocation()
  const isAdventure = location.pathname === '/cumpleanera' || location.pathname.startsWith('/cumpleanera/capitulo')
  useEffect(() => {
    if (isAdventure) prefs.set('lastAdventurePath', location.pathname)
  }, [isAdventure, location.pathname])
  const adventureTo = isAdventure ? '/cumpleanera' : (prefs.get('lastAdventurePath') ?? '/cumpleanera')

  const tab = (active: boolean) =>
    `flex min-h-14 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-semibold transition ${active ? 'text-rose-deep' : 'text-plum-soft'}`

  return (
    <div className="paper-bg relative min-h-dvh overflow-x-hidden">
      <Toaster />
      <FloralCorner className="pointer-events-none absolute -left-10 -top-10 h-40 w-40 opacity-60" />
      <header className="pt-safe relative z-10 mx-auto flex max-w-xl items-center justify-between px-5 pt-3">
        <p className="font-serif text-lg italic text-plum">{adventureConfig.appName}</p>
        <ConnectionIndicator status={status} compact onRetry={() => void store.refresh()} />
      </header>
      {fromCache && status !== 'loading' && (
        <p className="relative z-10 mx-auto mt-2 max-w-xl px-5 text-center text-xs text-plum-soft">Mostrando lo último guardado en este teléfono; puede estar desactualizado.</p>
      )}
      <main className="relative z-10 mx-auto max-w-xl px-4 pb-32 pt-4 sm:px-5">
        <Outlet />
      </main>
      {state?.started && (
        <nav className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-blush/60 bg-paper/95 backdrop-blur" aria-label="Navegación principal">
          <div className="mx-auto flex max-w-xl gap-1 px-3 pt-1">
            <NavLink to={adventureTo} className={() => tab(isAdventure)} end>
              <Compass className="h-6 w-6" aria-hidden />
              Aventura
            </NavLink>
            <NavLink to="/cumpleanera/regalos" className={({ isActive }) => tab(isActive)}>
              <Gift className="h-6 w-6" aria-hidden />
              Regalos
            </NavLink>
            <NavLink to="/cumpleanera/recuerdos" className={({ isActive }) => tab(isActive || location.pathname === '/cumpleanera/final')}>
              <span className="relative">
                <Images className="h-6 w-6" aria-hidden />
                {pendingUploads.length > 0 && (
                  <span className="absolute -right-2 -top-1 rounded-full bg-gold px-1 text-[10px] text-plum" aria-label={`${pendingUploads.length} fotos pendientes`}>
                    {pendingUploads.length}
                  </span>
                )}
              </span>
              Recuerdos
            </NavLink>
          </div>
        </nav>
      )}
    </div>
  )
}
