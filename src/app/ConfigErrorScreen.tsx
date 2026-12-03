import type { ConfigProblem } from '../lib/env'
import { Illustration } from '../components/illustrations/Illustration'

/** Se muestra si faltan variables de entorno (nunca una pantalla en blanco). */
export function ConfigErrorScreen({ problems }: { problems: ConfigProblem[] }) {
  return (
    <div className="paper-bg flex min-h-dvh items-center justify-center p-6">
      <div className="card max-w-lg p-6" role="alert">
        <Illustration name="envelope" className="mx-auto h-20 w-20" />
        <h1 className="mt-2 text-center text-2xl text-plum">Falta configurar la aplicación</h1>
        <p className="mt-2 text-center text-plum-soft">La aventura todavía no está conectada a Supabase.</p>
        <ul className="mt-4 space-y-2 text-sm">
          {problems.map((p) => (
            <li key={p.variable} className="rounded-xl bg-blush-soft p-3 text-plum">
              <code className="font-semibold">{p.variable}</code>: {p.problem}
            </li>
          ))}
        </ul>
        <p className="mt-4 text-xs text-plum-soft">
          Organizador: define las variables en <code>.env.local</code> (local) o en Vercel → Settings → Environment Variables y vuelve a desplegar. Consulta el README. Para probar sin Supabase usa <code>VITE_DEMO_MODE=true</code>.
        </p>
      </div>
    </div>
  )
}
