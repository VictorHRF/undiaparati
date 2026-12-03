import { Link } from 'react-router'
import { useAdventure } from '../../hooks/useAdventure'
import { useLocalStep } from '../../hooks/useLocalStep'
import { AdventureMap } from '../../components/adventure/AdventureMap'
import { LoadingScreen, ErrorState } from '../../components/common/States'
import { messages } from '../../config/messages'
import { adventureConfig } from '../../config/adventure'
import { Illustration } from '../../components/illustrations/Illustration'
import { WelcomePage, type WelcomeStep } from './WelcomePage'

/** /cumpleanera: bienvenida si no ha comenzado; mapa si ya comenzó; álbum destacado al terminar. */
export function AdventurePage() {
  const { state, memories, fatalError, store, status } = useAdventure()
  const [welcomeStep, setWelcomeStep] = useLocalStep<WelcomeStep>('welcome')

  if (!state) {
    if (fatalError) return <ErrorState message={fatalError.message} onRetry={() => void store.refresh()} />
    if (status === 'offline') return <ErrorState title="Sin conexión" message="Conéctate a internet para abrir tu aventura por primera vez." onRetry={() => void store.refresh()} />
    if (status === 'error') return <ErrorState message="No pudimos cargar la aventura. Revisa tu conexión." onRetry={() => void store.refresh()} />
    return <LoadingScreen />
  }

  if (!state.started || welcomeStep) return <WelcomePage step={state.started ? welcomeStep : null} setStep={setWelcomeStep} />

  return (
    <div className="flex flex-col gap-6">
      {state.finished && (
        <Link to="/cumpleanera/final" className="card flex items-center gap-4 p-5">
          <Illustration name="envelope" className="h-16 w-16 shrink-0" />
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">{adventureConfig.eventDateLabel}</p>
            <p className="font-serif text-2xl text-plum">{messages.album.title}</p>
            <p className="text-sm text-plum-soft">{memories.length} fotos · toca para verlas</p>
          </div>
        </Link>
      )}
      <AdventureMap state={state} memories={memories} />
    </div>
  )
}
