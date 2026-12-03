/**
 * Validación de variables de entorno al iniciar.
 * Todas son PÚBLICAS (se incrustan en el bundle). Nunca uses VITE_* para secretos.
 */
export type AppConfig =
  | { mode: 'supabase'; supabaseUrl: string; supabaseKey: string; adventureId: string }
  | { mode: 'demo'; adventureId: string }

export interface ConfigProblem {
  variable: string
  problem: string
}

export const DEMO_ADVENTURE_ID = '00000000-0000-4000-8000-000000000000'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function readConfig(env: Record<string, string | undefined> = import.meta.env): { config: AppConfig | null; problems: ConfigProblem[] } {
  if (env.VITE_DEMO_MODE === 'true') {
    return { config: { mode: 'demo', adventureId: DEMO_ADVENTURE_ID }, problems: [] }
  }
  const problems: ConfigProblem[] = []
  const url = (env.VITE_SUPABASE_URL ?? '').trim()
  const key = (env.VITE_SUPABASE_PUBLISHABLE_KEY ?? '').trim()
  const adventureId = (env.VITE_ADVENTURE_ID ?? '').trim()

  if (!url) problems.push({ variable: 'VITE_SUPABASE_URL', problem: 'No está definida.' })
  else if (!/^https?:\/\/[^\s]+$/.test(url)) problems.push({ variable: 'VITE_SUPABASE_URL', problem: 'Debe ser una URL (https://xxxx.supabase.co).' })
  if (!key) problems.push({ variable: 'VITE_SUPABASE_PUBLISHABLE_KEY', problem: 'No está definida.' })
  else if (/service_role|sb_secret_/.test(key) || isServiceRoleJwt(key)) {
    problems.push({ variable: 'VITE_SUPABASE_PUBLISHABLE_KEY', problem: 'Parece una clave SECRETA. Usa la clave pública (publishable/anon).' })
  }
  if (!adventureId) problems.push({ variable: 'VITE_ADVENTURE_ID', problem: 'No está definida.' })
  else if (!UUID_RE.test(adventureId)) problems.push({ variable: 'VITE_ADVENTURE_ID', problem: 'Debe ser un UUID.' })

  if (problems.length) return { config: null, problems }
  return { config: { mode: 'supabase', supabaseUrl: url.replace(/\/$/, ''), supabaseKey: key, adventureId }, problems }
}

function isServiceRoleJwt(key: string): boolean {
  const parts = key.split('.')
  if (parts.length !== 3) return false
  try {
    const payload = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/'))) as { role?: string }
    return payload.role === 'service_role'
  } catch {
    return false
  }
}
