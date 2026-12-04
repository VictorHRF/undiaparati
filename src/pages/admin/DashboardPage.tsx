import { useEffect } from 'react'
import { Link } from 'react-router'
import { useAdventure } from '../../hooks/useAdventure'
import { chapterById } from '../../config/chapters'
import { activityDisplayName, completedChapterCount, homeRoundsView, progressPercent, receivedGiftCount } from '../../domain/adventureSelectors'
import { LoadingScreen, ErrorState, ProgressBar, Notice } from '../../components/common/States'
import { syncLabels } from '../../components/common/ConnectionIndicator'
import { AdminActionButton, EventList, Panel, Stat, StatusBadge } from '../../components/admin/adminPieces'
import { WildcardManager } from '../../components/admin/WildcardManager'
import { outdoorOptions, foodOptions, homeActivities } from '../../config/activities'

const fmt = new Intl.DateTimeFormat('es-MX', { dateStyle: 'medium', timeStyle: 'medium' })

export function DashboardPage() {
  const { state, version, updatedAt, memories, pendingUploads, events, store, status, fatalError, online, realtime, lastSyncedAt, fromCache } = useAdventure()
  useEffect(() => {
    void store.loadEvents(30)
  }, [store])

  if (!state) {
    if (fatalError) return <ErrorState message={fatalError.message} detail={fatalError.detail} onRetry={() => void store.refresh()} />
    return <LoadingScreen label="Conectando con la aventura…" />
  }
  const current = chapterById[state.currentChapterId]
  const currentActivity = state.currentActivityId
  const home = homeRoundsView(state)

  return (
    <div className="flex flex-col gap-4">
      {fromCache && <Notice tone="warn">Mostrando la copia local; todavía no se confirma con Supabase.</Notice>}
      <Panel title="Sincronización">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Estado" value={syncLabels[status]} />
          <Stat label="Conexión" value={online ? 'En línea' : 'Sin internet'} sub={`Realtime: ${realtime}`} />
          <Stat label="Versión" value={`v${version}`} sub={updatedAt ? fmt.format(new Date(updatedAt)) : '—'} />
          <Stat label="Última consulta" value={lastSyncedAt ? new Date(lastSyncedAt).toLocaleTimeString('es-MX') : '—'} />
        </div>
      </Panel>

      <Panel title="Progreso">
        <ProgressBar value={progressPercent(state)} label="Progreso general" />
        <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Capítulo actual" value={`${current.number}. ${current.title}`} sub={<StatusBadge status={state.chapters[current.id].status} />} />
          <Stat label="Actividad en curso" value={currentActivity ? activityDisplayName(state, currentActivity) : 'Ninguna'} />
          <Stat label="Capítulos" value={`${completedChapterCount(state)} / 7`} />
          <Stat label="Regalos recibidos" value={`${receivedGiftCount(state)} / 5`} />
          <Stat
            label="Casa"
            value={home.currentRound ? `Ronda ${home.currentRound} de 3` : 'Terminado'}
            sub={home.pending.length ? `Pendientes: ${home.pending.map((a) => homeActivities[a].name).join(', ')}` : home.rounds.length ? `Orden: ${home.rounds.map((r) => homeActivities[r.activityId].name).join(' → ')}` : undefined}
          />
          <Stat label="Exterior" value={state.outdoor.selected ? outdoorOptions[state.outdoor.selected].name : '—'} sub={state.outdoor.confirmed ? 'Confirmada' : `${state.outdoor.revealed.length} cartas reveladas`} />
          <Stat label="Comida" value={state.lunch.selected ? foodOptions[state.lunch.selected].name : '—'} sub={state.lunch.confirmed ? 'Confirmada' : state.lunch.selected ? 'Sin confirmar' : ''} />
          <Stat label="Fotografías" value={memories.length} sub={pendingUploads.length ? `${pendingUploads.length} pendientes aquí` : undefined} />
          <Stat label="Estado" value={state.finished ? 'Terminada' : state.started ? 'En curso' : 'Sin comenzar'} />
        </div>
        {currentActivity && (
          <div className="mt-3 flex flex-wrap gap-2">
            <AdminActionButton
              action={{ type: 'ADMIN_COMPLETE_ACTIVITY', activityId: currentActivity }}
              label={`Completar «${activityDisplayName(state, currentActivity)}»`}
              variant="secondary"
              confirm={{ title: '¿Marcar la actividad actual como completada?', body: 'Úsalo solo si Yani no pudo marcarla desde su teléfono.' }}
            />
          </div>
        )}
      </Panel>

      <Panel title="Comodines">
        <WildcardManager state={state} />
      </Panel>

      <Panel
        title="Acciones recientes"
        actions={
          <Link to="/admin/historial" className="text-sm font-semibold text-rose-deep underline">
            Ver todo
          </Link>
        }
      >
        <EventList events={events.slice(0, 8)} />
      </Panel>
    </div>
  )
}
