import { Link } from 'react-router'
import { useAdventure } from '../../hooks/useAdventure'
import { messages } from '../../config/messages'
import { adventureConfig } from '../../config/adventure'
import { LoadingScreen } from '../../components/common/States'
import { MemoryGallery } from '../../components/memories/MemoryGallery'
import { AlbumDownload } from '../../components/memories/AlbumDownload'
import { MemoryCapture } from '../../components/memories/MemoryCapture'
import { PendingUploads } from '../../components/memories/PendingUploads'
import { activitySummary } from '../../domain/adventureSelectors'
import { gifts } from '../../config/gifts'
import { Illustration } from '../../components/illustrations/Illustration'
import { Paragraphs } from '../../components/adventure/pieces'

/** «Los recuerdos de nuestro día»: resumen, fotos reales, regalos, fecha y mensaje final. */
export function FinalPage() {
  const { state, memories } = useAdventure()
  if (!state) return <LoadingScreen />
  const done = activitySummary(state).filter((a) => a.status === 'COMPLETED')
  return (
    <div className="flex flex-col gap-6">
      <header className="text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-rose">{adventureConfig.eventDateLabel}</p>
        <h1 className="text-4xl text-plum">{messages.album.title}</h1>
        <p className="font-serif italic text-plum-soft">{adventureConfig.subtitle}</p>
      </header>
      {!state.finished && (
        <p className="rounded-2xl bg-blush-soft p-3 text-center text-sm text-plum">
          La aventura todavía no termina. <Link to="/cumpleanera" className="font-semibold underline">Volver al mapa</Link>
        </p>
      )}
      <section className="card p-5">
        <h2 className="mb-3 text-xl text-plum">Lo que vivimos</h2>
        {done.length ? (
          <ol className="space-y-1.5 text-plum">
            {done.map((a, i) => (
              <li key={a.activityId}>
                <span className="font-serif text-rose">{i + 1}.</span> {a.label}
              </li>
            ))}
          </ol>
        ) : (
          <p className="text-plum-soft">Aquí aparecerán las actividades realizadas.</p>
        )}
      </section>
      <section className="card p-5">
        <h2 className="mb-3 text-xl text-plum">Regalos</h2>
        <ul className="grid grid-cols-5 gap-2">
          {state.receivedGiftOrder.map((g) => (
            <li key={g} className="flex flex-col items-center gap-1 text-center">
              <Illustration name={gifts[g].illustration} className="h-12 w-12" />
              <span className="text-[10px] leading-tight text-plum-soft">{gifts[g].name}</span>
            </li>
          ))}
        </ul>
      </section>
      <MemoryGallery memories={memories} emptyText={messages.album.empty} />
      <section className="card flex flex-col gap-3 p-4" aria-label="Agregar más recuerdos">
        <h2 className="text-lg text-plum">Agregar más recuerdos</h2>
        <MemoryCapture chapterId="general" activityId={null} compact />
      </section>
      <PendingUploads />
      <AlbumDownload />
      <p className="text-center text-xs text-plum-soft">Te recomendamos descargar el álbum para conservarlo siempre, pase lo que pase con la app.</p>
      {state.finished && (
        <div className="rounded-[2rem] bg-paper p-6 text-center font-serif text-lg text-plum shadow-lift">
          <Paragraphs lines={messages.final.closing} />
        </div>
      )}
    </div>
  )
}
