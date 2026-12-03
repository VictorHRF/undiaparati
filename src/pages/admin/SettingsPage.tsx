import { useRef, useState } from 'react'
import { Link } from 'react-router'
import { useAction, useAdventure } from '../../hooks/useAdventure'
import { buildBackup, downloadBlob, readBackup } from '../../services/exportService'
import { stateCache, signedUrlCache } from '../../services/localStorageService'
import type { AdventureState } from '../../types/adventure'
import { LoadingScreen, Notice } from '../../components/common/States'
import { Button } from '../../components/common/Button'
import { ConfirmationDialog } from '../../components/common/ConfirmationDialog'
import { toast } from '../../components/common/Toaster'
import { Panel } from '../../components/admin/adminPieces'
import { WildcardManager } from '../../components/admin/WildcardManager'

export function SettingsPage() {
  const { state, adventure, version, memories, store } = useAdventure()
  const { run, pending } = useAction()
  const fileRef = useRef<HTMLInputElement>(null)
  const [restore, setRestore] = useState<AdventureState | null>(null)
  const [resetOpen, setResetOpen] = useState(false)
  const [fullOpen, setFullOpen] = useState<0 | 1 | 2>(0)
  const [phrase, setPhrase] = useState('')
  const [busy, setBusy] = useState(false)
  if (!state) return <LoadingScreen />

  async function exportBackup() {
    await store.loadEvents(500)
    const snap = store.getSnapshot()
    downloadBlob(
      buildBackup({ adventure, version, state: state!, memories, events: snap.events }),
      `un-dia-para-ti-respaldo-${new Date().toISOString().replace(/[:.]/g, '-')}.json`,
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <Panel title="Comodines (corrección)">
        <WildcardManager state={state} detailed />
      </Panel>

      <Panel title="Respaldo y exportación">
        <p className="mb-3 text-sm text-plum-soft">El JSON incluye progreso, metadatos de fotos e historial. Las fotos se descargan en ZIP desde «Fotos».</p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => void exportBackup()}>
            Exportar JSON
          </Button>
          <Button size="sm" variant="ghost" onClick={() => fileRef.current?.click()}>
            Importar respaldo…
          </Button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={async (e) => {
              const f = e.target.files?.[0]
              e.target.value = ''
              if (!f) return
              const res = await readBackup(f)
              if ('errors' in res) toast(`Respaldo inválido: ${res.errors.join('; ')}`, 'error')
              else setRestore(res.state)
            }}
          />
        </div>
        <Link to="/admin/historial" className="mt-3 inline-block text-sm font-semibold text-rose-deep underline">
          Ver historial de acciones
        </Link>
      </Panel>

      <Panel title="Entorno">
        <dl className="grid gap-1 text-sm text-plum">
          <div>
            <dt className="inline font-semibold">Modo: </dt>
            <dd className="inline">{store.backend.mode === 'demo' ? 'Demostración local' : 'Supabase'}</dd>
          </div>
          <div>
            <dt className="inline font-semibold">Aventura: </dt>
            <dd className="inline break-all font-mono text-xs">{store.backend.adventureId}</dd>
          </div>
          <div>
            <dt className="inline font-semibold">Tipo: </dt>
            <dd className="inline">{adventure?.isTest ? 'PRUEBAS' : 'REAL'}</dd>
          </div>
          <div>
            <dt className="inline font-semibold">Versión del estado: </dt>
            <dd className="inline">v{version} · epoch de fotos {state.memoryEpoch}</dd>
          </div>
        </dl>
        <Button
          className="mt-3"
          size="sm"
          variant="ghost"
          onClick={() => {
            stateCache.clear(store.backend.adventureId)
            signedUrlCache.clear(store.backend.adventureId)
            toast('Caché local borrada; se recargará desde Supabase', 'success')
            void store.refresh()
          }}
        >
          Borrar caché local de este teléfono
        </Button>
      </Panel>

      <section className="mt-6 rounded-2xl border-2 border-dashed border-[#c98b84] bg-paper p-4" aria-label="Zona de reinicio">
        <h2 className="font-sans text-base font-bold text-[#8a3a33]">Zona de reinicio</h2>
        <p className="mb-3 text-sm text-plum-soft">Acciones destructivas. Afectan a ambos teléfonos de inmediato.</p>
        {!adventure?.isTest && store.backend.mode !== 'demo' && (
          <Notice tone="warn">Estás en la aventura REAL. Para practicar usa la aventura de pruebas (otra VITE_ADVENTURE_ID).</Notice>
        )}
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Button variant="secondary" onClick={() => setResetOpen(true)}>
            Reiniciar progreso (conserva fotos)
          </Button>
          <Button variant="danger" onClick={() => setFullOpen(1)}>
            Reinicio completo (borra fotos)
          </Button>
        </div>
      </section>

      <ConfirmationDialog
        open={!!restore}
        title="¿Restaurar este respaldo?"
        tone="danger"
        confirmLabel="Restaurar"
        loading={pending}
        onCancel={() => setRestore(null)}
        onConfirm={async () => {
          if (!restore) return
          const res = await run({ type: 'ADMIN_RESTORE_STATE', state: restore })
          setRestore(null)
          toast(res.ok ? 'Respaldo restaurado' : `${res.message} [${res.code}]`, res.ok ? 'success' : 'error')
        }}
      >
        Se reemplazará el progreso actual por el del respaldo (las fotos no cambian). Ambos teléfonos lo verán al instante.
      </ConfirmationDialog>

      <ConfirmationDialog
        open={resetOpen}
        title="¿Reiniciar el progreso?"
        tone="danger"
        confirmLabel="Sí, reiniciar progreso"
        loading={pending}
        onCancel={() => setResetOpen(false)}
        onConfirm={async () => {
          const res = await run({ type: 'ADMIN_RESET_PROGRESS' })
          setResetOpen(false)
          toast(res.ok ? 'Progreso reiniciado' : `${res.message} [${res.code}]`, res.ok ? 'success' : 'error')
        }}
      >
        Se restablecen capítulos, actividades, selecciones, cartas, comodines, regalos y disponibilidad. Las fotos y los datos de lugares se conservan.
      </ConfirmationDialog>

      <ConfirmationDialog
        open={fullOpen === 1}
        title="Reinicio completo"
        tone="danger"
        confirmLabel="Entiendo, continuar"
        onCancel={() => setFullOpen(0)}
        onConfirm={() => {
          setPhrase('')
          setFullOpen(2)
        }}
      >
        Además de reiniciar el progreso, <strong>se eliminarán TODAS las fotografías</strong> del álbum compartido y de Storage, y se descartarán las fotos pendientes. Descarga el álbum antes si quieres conservarlo.
      </ConfirmationDialog>

      <ConfirmationDialog
        open={fullOpen === 2}
        title="Confirmación final"
        tone="danger"
        confirmLabel="Borrar todo definitivamente"
        loading={busy}
        confirmDisabled={phrase !== 'BORRAR TODO'}
        onCancel={() => setFullOpen(0)}
        onConfirm={async () => {
          setBusy(true)
          const res = await store.resetFull(phrase)
          setBusy(false)
          setFullOpen(0)
          toast(res.ok ? 'Reinicio completo realizado' : `${res.message} [${res.code}]`, res.ok ? 'success' : 'error')
        }}
      >
        <label className="grid gap-2 text-sm">
          Escribe <strong>BORRAR TODO</strong> para confirmar que se eliminarán las fotografías:
          <input
            value={phrase}
            onChange={(e) => setPhrase(e.target.value)}
            className="min-h-11 rounded-lg border border-[#c98b84] bg-cream px-3 text-plum"
            autoCapitalize="characters"
            autoComplete="off"
            aria-label="Frase de confirmación"
          />
        </label>
      </ConfirmationDialog>
    </div>
  )
}
