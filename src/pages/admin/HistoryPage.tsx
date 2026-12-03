import { useEffect, useState } from 'react'
import { useAdventure } from '../../hooks/useAdventure'
import { Button } from '../../components/common/Button'
import { EventList, Panel } from '../../components/admin/adminPieces'

export function HistoryPage() {
  const { events, store } = useAdventure()
  const [limit, setLimit] = useState(100)
  useEffect(() => {
    void store.loadEvents(limit)
  }, [store, limit])
  return (
    <div className="flex flex-col gap-4">
      <Panel title="Historial de acciones">
        <p className="mb-2 text-xs text-plum-soft">Registro informativo (no es una auditoría de seguridad: no hay autenticación). Se actualiza en tiempo real.</p>
        <EventList events={events} />
        {events.length >= limit && (
          <Button size="sm" variant="ghost" className="mt-2" onClick={() => setLimit((l) => l + 200)}>
            Cargar más
          </Button>
        )}
      </Panel>
    </div>
  )
}
