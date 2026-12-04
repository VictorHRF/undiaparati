// @vitest-environment node
/**
 * Ejecuta las migraciones reales en PostgreSQL (PGlite, WASM) y verifica:
 *  - Paridad: el RPC produce el mismo estado / código de error que el reductor TS.
 *  - Concurrencia: versión esperada, idempotencia por action_id.
 *  - Fotografías: registro idempotente, epoch, rutas, archivo faltante, reinicio completo.
 * Supabase-específico (storage.*, roles anon) se simula con stubs mínimos.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { PGlite } from '@electric-sql/pglite'
import { beforeAll, describe, expect, it } from 'vitest'
import { applyAction, DomainError } from '../domain/adventureRules'
import { createInitialState } from '../domain/initialState'
import { parseAdventureState } from '../domain/stateSchema'
import type { AdventureAction, AdventureState } from '../types/adventure'
import { adminJourney, fullJourney, mysteryAdminJourney, mysteryJourney, resolveStep, toOutdoor, type Step } from './scenarios'

const root = join(__dirname, '..', '..', 'supabase')

const STUBS = `
  do $$ begin
    if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
    if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  end $$;
  create schema if not exists storage;
  create table if not exists storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
  create table if not exists storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text, name text, created_at timestamptz default now());
  create or replace function storage.foldername(name text) returns text[] language sql as $f$
    select (string_to_array(name, '/'))[1:array_length(string_to_array(name, '/'), 1) - 1] $f$;
  create or replace function storage.filename(name text) returns text language sql as $f$
    select (string_to_array(name, '/'))[array_length(string_to_array(name, '/'), 1)] $f$;
  alter table storage.objects enable row level security;
`

type RpcResult = { ok: boolean; error?: string; state?: AdventureState; version?: number; duplicate?: boolean; [k: string]: unknown }

let db: PGlite
let adventureId: string

async function rpc(type: string, payload: object, opts: { version?: number | null; actionId?: string; source?: string } = {}) {
  const res = await db.query<{ r: RpcResult }>('select public.apply_action($1, $2, $3, $4, $5, $6) as r', [
    adventureId,
    opts.actionId ?? randomUUID(),
    type,
    JSON.stringify(payload),
    opts.version ?? null,
    opts.source ?? 'participant',
  ])
  return res.rows[0].r
}

async function currentRow() {
  const res = await db.query<{ state: AdventureState; version: number }>(
    'select state, version from public.adventure_state where adventure_id = $1',
    [adventureId],
  )
  return res.rows[0]
}

/** Sustituye marcas de tiempo por un indicador para comparar estructuras. */
function normalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(normalize)
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value)
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, k.endsWith('At') ? (v === null ? null : '<ts>') : normalize(v)]),
    )
  }
  return value
}

async function runParity(steps: Step[], initial: AdventureState = createInitialState()) {
  await db.query('update public.adventure_state set state = $2 where adventure_id = $1', [adventureId, JSON.stringify(initial)])
  let tsState = structuredClone(initial)
  const codes: string[] = []
  for (const step of steps) {
    const action = resolveStep(step, tsState)
    const { type, ...payload } = action as AdventureAction & Record<string, unknown>
    const sql = await rpc(type, payload)
    let tsError: string | null = null
    try {
      tsState = applyAction(tsState, action, {
        now: new Date().toISOString(),
        shuffle: () => [...sql.state!.outdoor.deck],
        // El sorteo en casa lo decide el servidor: TS reproduce su resultado.
        pickHome: (pending) => sql.state!.mystery?.homeRounds.at(-1)?.activityId ?? pending[0],
      })
    } catch (e) {
      tsError = (e as DomainError).code
    }
    expect({ step: type, error: sql.ok ? null : sql.error }).toEqual({ step: type, error: tsError })
    if (tsError) codes.push(tsError)
    expect(normalize(sql.state)).toEqual(normalize(tsState))
    expect(parseAdventureState(sql.state)).not.toBeNull()
  }
  return codes
}

beforeAll(async () => {
  db = new PGlite()
  await db.exec(STUBS)
  for (const file of readdirSync(join(root, 'migrations')).sort()) {
    await db.exec(readFileSync(join(root, 'migrations', file), 'utf8'))
  }
  await db.exec(readFileSync(join(root, 'seed.sql'), 'utf8'))
  const res = await db.query<{ id: string }>('select id from public.adventures where is_test = true')
  adventureId = res.rows[0].id
}, 60_000)

describe('Migraciones', () => {
  it('crean la aventura real y la de pruebas con el estado inicial idéntico al de TS', async () => {
    const count = await db.query<{ n: number }>('select count(*)::int as n from public.adventures')
    expect(count.rows[0].n).toBe(2)
    const row = await currentRow()
    expect(row.version).toBe(1)
    expect(row.state).toEqual(createInitialState())
  })

  it('el seed es idempotente', async () => {
    await db.exec(readFileSync(join(root, 'seed.sql'), 'utf8'))
    const count = await db.query<{ n: number }>('select count(*)::int as n from public.adventures')
    expect(count.rows[0].n).toBe(2)
  })

  it('anon no puede ejecutar funciones internas ni escribir tablas', async () => {
    const res = await db.query<{ internal: boolean; apply: boolean; ins: boolean }>(`
      select has_function_privilege('anon', 'public.udpt_transition(jsonb,text,jsonb,timestamptz)', 'execute') as internal,
             has_function_privilege('anon', 'public.apply_action(uuid,uuid,text,jsonb,integer,text)', 'execute') as apply,
             has_table_privilege('anon', 'public.adventure_state', 'update') as ins`)
    expect(res.rows[0]).toEqual({ internal: false, apply: true, ins: false })
  })
})

describe('Paridad reductor TS ↔ PL/pgSQL', () => {
  it('recorrido completo con errores intercalados', async () => {
    const codes = await runParity(fullJourney)
    expect(codes).toContain('NO_WILDCARDS')
    const row = await currentRow()
    expect(row.state.finished).toBe(true)
  })

  it('recorrido administrativo', async () => {
    await runParity(adminJourney)
  })

  for (const order of [
    ['ping-pong', 'massage', 'mario-kart'],
    ['mario-kart', 'ping-pong', 'massage'],
  ] as const) {
    it(`orden libre ${order.join(' → ')}`, async () => {
      await runParity(toOutdoor([...order]))
    })
  }

  it('el mazo se baraja una sola vez en el servidor', async () => {
    await runParity(toOutdoor())
    const before = (await currentRow()).state.outdoor.deck
    expect([...before].sort()).toEqual(['board-games', 'bowling', 'go-karts', 'mini-golf', 'park-bike'])
    await rpc('REVEAL_RANDOM_CARD', { index: 0 })
    await rpc('ADMIN_SET_OPTION_ENABLED', { kind: 'outdoor', optionId: 'bowling', enabled: false })
    expect((await currentRow()).state.outdoor.deck).toEqual(before)
  })
})

describe('Tarjetas misteriosas (paridad y sorteo atómico)', () => {
  it('desayuno, tres rondas en casa y postre con errores intercalados', async () => {
    const codes = await runParity(mysteryJourney)
    expect(codes).toEqual([
      'NOT_STARTED', 'INVALID_ACTION', 'ALREADY_DONE', 'CHAPTER_LOCKED', 'INVALID_ACTION', 'INVALID_ACTION',
      'ACTIVITY_IN_PROGRESS', 'ALREADY_DONE', 'INVALID_ACTION',
    ])
    const { state } = await currentRow()
    expect(state.mystery!.breakfastCard).toBe(2)
    expect(state.mystery!.dessertCard).toBe(1)
    const rounds = state.mystery!.homeRounds
    expect(rounds.map((r) => [r.round, r.cardIndex])).toEqual([[1, 1], [2, 0], [3, 2]])
    // Exactamente tres actividades distintas, en el orden real, con sus tres regalos.
    expect(new Set(rounds.map((r) => r.activityId)).size).toBe(3)
    expect(state.home.order).toEqual(rounds.map((r) => r.activityId))
    expect(['board-game', 'crocs', 'mario-keychain'].every((g) => state.receivedGiftOrder.includes(g as never))).toBe(true)
    // Ningún comodín se consumió fuera de su capítulo.
    expect(state.outdoor.wildcards.used).toBe(0)
    expect(state.lunch.wildcards.used).toBe(0)
  })

  it('intervención administrativa entre rondas', async () => {
    await runParity(mysteryAdminJourney)
  })

  it('el estado de producción anterior (sin «mystery») sigue funcionando', async () => {
    const legacy = createInitialState() as Partial<AdventureState>
    delete legacy.mystery
    await runParity(mysteryJourney, legacy as AdventureState)
    expect((await currentRow()).state.mystery!.homeRounds).toHaveLength(3)
    // Y los recorridos existentes sin tarjetas tampoco cambian.
    await runParity(fullJourney, legacy as AdventureState)
  })

  it('el sorteo se resuelve una sola vez: dos teléfonos con la misma versión, pulsación doble y reintentos', async () => {
    await runParity(toOutdoor([]))
    const { version } = await currentRow()
    const actionId = randomUUID()
    const yani = await rpc('DRAW_HOME_ACTIVITY', { cardIndex: 0 }, { version, actionId })
    const otherPhone = await rpc('DRAW_HOME_ACTIVITY', { cardIndex: 2 }, { version })
    const retry = await rpc('DRAW_HOME_ACTIVITY', { cardIndex: 0 }, { version, actionId })
    expect(yani.ok).toBe(true)
    expect(otherPhone.error).toBe('VERSION_CONFLICT')
    expect(retry.duplicate).toBe(true)
    const drawn = yani.state!.currentActivityId
    expect(retry.state!.currentActivityId).toBe(drawn)
    const again = await rpc('DRAW_HOME_ACTIVITY', { cardIndex: 1 })
    expect(again.error).toBe('ACTIVITY_IN_PROGRESS')
    const { state } = await currentRow()
    expect(state.mystery!.homeRounds).toHaveLength(1)
    expect(state.currentActivityId).toBe(drawn)
    const ev = await db.query<{ payload: { _result: { activityId: string; round: number } } }>(
      'select payload from public.adventure_events where action_id = $1', [actionId])
    expect(ev.rows[0].payload._result).toEqual({ activityId: drawn, round: 1 })
  })

  it('el sorteo no siempre elige la misma actividad', async () => {
    const seen = new Set<string>()
    for (let i = 0; i < 25 && seen.size < 3; i++) {
      await runParity(toOutdoor([]))
      seen.add((await rpc('DRAW_HOME_ACTIVITY', { cardIndex: 0 })).state!.currentActivityId!)
    }
    expect(seen.size).toBe(3)
  })

  it('restaurar valida la clave «mystery»', async () => {
    const bad = { ...createInitialState(), mystery: { breakfastCard: 7, dessertCard: null, homeRounds: [] } }
    expect((await rpc('ADMIN_RESTORE_STATE', { state: bad }, { source: 'admin' })).error).toBe('INVALID_STATE')
    const badRound = { ...createInitialState(), mystery: { breakfastCard: null, dessertCard: null, homeRounds: [{ round: 1, cardIndex: 0, activityId: 'bowling', revealedAt: null }] } }
    expect((await rpc('ADMIN_RESTORE_STATE', { state: badRound }, { source: 'admin' })).error).toBe('INVALID_STATE')
    const legacy = createInitialState() as Partial<AdventureState>
    delete legacy.mystery
    expect((await rpc('ADMIN_RESTORE_STATE', { state: legacy }, { source: 'admin' })).ok).toBe(true)
  })

  it('anon no puede ejecutar las funciones internas nuevas', async () => {
    const res = await db.query<{ a: boolean; b: boolean; c: boolean }>(`
      select has_function_privilege('anon', 'public.udpt_transition_v1(jsonb,text,jsonb,timestamptz)', 'execute') as a,
             has_function_privilege('anon', 'public.udpt_ensure_mystery(jsonb)', 'execute') as b,
             has_function_privilege('anon', 'public.apply_action(uuid,uuid,text,jsonb,integer,text)', 'execute') as c`)
    expect(res.rows[0]).toEqual({ a: false, b: false, c: true })
  })
})

describe('Concurrencia e idempotencia (escenarios 4 y 13)', () => {
  it('rechaza versiones antiguas y conserva ambas operaciones al reintentar', async () => {
    await runParity(toOutdoor())
    const { version } = await currentRow()
    // Admin y cumpleañera parten de la misma versión.
    const admin = await rpc('ADMIN_ADJUST_WILDCARDS', { pool: 'outdoor', grantedDelta: 1, usedDelta: 0 }, { version, source: 'admin' })
    expect(admin.ok).toBe(true)
    const yani = await rpc('REVEAL_RANDOM_CARD', { index: 0 }, { version })
    expect(yani.ok).toBe(false)
    expect(yani.error).toBe('VERSION_CONFLICT')
    expect(yani.version).toBe(version + 1)
    const retry = await rpc('REVEAL_RANDOM_CARD', { index: 0 }, { version: yani.version })
    expect(retry.ok).toBe(true)
    expect(retry.state!.outdoor.wildcards).toEqual({ granted: 3, used: 0 })
    expect(retry.state!.outdoor.revealed).toHaveLength(1)
  })

  it('el mismo action_id aplicado dos veces no duplica', async () => {
    await runParity(toOutdoor([]))
    await rpc('SELECT_HOME_ACTIVITY', { activityId: 'massage' })
    const actionId = randomUUID()
    const first = await rpc('COMPLETE_ACTIVITY', { activityId: 'massage' }, { actionId })
    const second = await rpc('COMPLETE_ACTIVITY', { activityId: 'massage' }, { actionId, version: 1 })
    expect(first.ok && second.ok).toBe(true)
    expect(second.duplicate).toBe(true)
    expect(second.version).toBe(first.version)
    const events = await db.query<{ n: number }>('select count(*)::int as n from public.adventure_events where action_id = $1', [actionId])
    expect(events.rows[0].n).toBe(1)
  })

  it('operaciones concurrentes (sin versión esperada) se serializan sin perder cambios — PGlite usa una sola conexión', async () => {
    await runParity(toOutdoor())
    const results = await Promise.all([
      rpc('ADMIN_ADJUST_WILDCARDS', { pool: 'outdoor', grantedDelta: 1, usedDelta: 0 }, { source: 'admin' }),
      rpc('REVEAL_RANDOM_CARD', { index: 1 }),
      rpc('ADMIN_ADJUST_WILDCARDS', { pool: 'lunch', grantedDelta: 1, usedDelta: 0 }, { source: 'admin' }),
    ])
    expect(results.every((r) => r.ok)).toBe(true)
    const { state } = await currentRow()
    expect(state.outdoor.wildcards.granted).toBe(3)
    expect(state.lunch.wildcards.granted).toBe(2)
    expect(state.outdoor.revealed).toHaveLength(1)
  })

  it('valida parámetros', async () => {
    expect((await rpc('NOPE', {})).error).toBe('INVALID_ACTION')
    expect((await rpc('START_ADVENTURE', {}, { source: 'hacker' })).error).toBe('INVALID_ACTION')
    const missing = await db.query<{ r: RpcResult }>('select public.apply_action($1, $2, $3, $4) as r', [
      randomUUID(), randomUUID(), 'START_ADVENTURE', '{}',
    ])
    expect(missing.rows[0].r.error).toBe('NOT_FOUND')
    expect((await rpc('ADMIN_RESTORE_STATE', { state: { schemaVersion: 1 } }, { source: 'admin' })).error).toBe('INVALID_STATE')
    const ok = await rpc('ADMIN_RESTORE_STATE', { state: createInitialState() }, { source: 'admin' })
    expect(ok.ok).toBe(true)
  })
})

describe('Fotografías (RPC)', () => {
  const memory = (id: string, folder = 'ping-pong', extra: object = {}) => ({
    id,
    chapterId: 'home',
    activityId: 'ping-pong',
    storagePath: `${adventureId}/${folder}/${id}.jpg`,
    thumbnailPath: `${adventureId}/${folder}/${id}-thumb.jpg`,
    mimeType: 'image/jpeg',
    fileSize: 123456,
    width: 1920,
    height: 1440,
    originalFilename: 'IMG_0001.jpg',
    capturedAt: '2026-12-05T17:00:00Z',
    ...extra,
  })
  const register = async (m: object, epoch: number) =>
    (await db.query<{ r: RpcResult }>('select public.register_memory($1, $2, $3, $4) as r', [adventureId, JSON.stringify(m), epoch, 'admin'])).rows[0].r
  const putObject = (name: string) => db.query(`insert into storage.objects (bucket_id, name) values ('birthday-memories', $1)`, [name])

  it('registra de forma idempotente y exige el archivo en Storage', async () => {
    const id = randomUUID()
    const m = memory(id)
    expect((await register(m, (await currentRow()).state.memoryEpoch)).error).toBe('FILE_MISSING')
    await putObject(m.storagePath)
    await putObject(m.thumbnailPath)
    const epoch = (await currentRow()).state.memoryEpoch
    const first = await register(m, epoch)
    expect(first.ok).toBe(true)
    const second = await register(m, epoch)
    expect(second.ok && second.duplicate).toBe(true)
    const n = await db.query<{ n: number }>('select count(*)::int as n from public.memories where id = $1', [id])
    expect(n.rows[0].n).toBe(1)
  })

  it('rechaza rutas manipuladas', async () => {
    const id = randomUUID()
    const bad = await register(memory(id, 'massage'), (await currentRow()).state.memoryEpoch)
    expect(bad.error).toBe('INVALID_ACTION')
  })

  it('reinicio de progreso conserva fotos; reinicio completo las borra e invalida pendientes antiguas', async () => {
    const before = await db.query<{ n: number }>('select count(*)::int as n from public.memories')
    expect(before.rows[0].n).toBeGreaterThan(0)
    const reset = await rpc('ADMIN_RESET_PROGRESS', {}, { source: 'admin' })
    expect(reset.ok).toBe(true)
    expect((await db.query<{ n: number }>('select count(*)::int as n from public.memories')).rows[0].n).toBe(before.rows[0].n)

    const oldEpoch = (await currentRow()).state.memoryEpoch
    const wrong = (await db.query<{ r: RpcResult }>('select public.reset_adventure_full($1, $2, $3) as r', [adventureId, randomUUID(), 'si'])).rows[0].r
    expect(wrong.error).toBe('CONFIRMATION_REQUIRED')
    const full = (await db.query<{ r: RpcResult }>('select public.reset_adventure_full($1, $2, $3) as r', [adventureId, randomUUID(), 'BORRAR TODO'])).rows[0].r
    expect(full.ok).toBe(true)
    expect((full.paths as string[]).length).toBe(2)
    expect(full.state!.memoryEpoch).toBe(oldEpoch + 1)
    expect((await db.query<{ n: number }>('select count(*)::int as n from public.memories')).rows[0].n).toBe(0)

    // Una subida pendiente tomada antes del reinicio no puede restaurarse.
    const id = randomUUID()
    const m = memory(id)
    await putObject(m.storagePath)
    expect((await register(m, oldEpoch)).error).toBe('STALE_EPOCH')
    expect((await register(m, oldEpoch + 1)).ok).toBe(true)
  })

  it('descripción y borrado devuelven rutas para limpiar Storage', async () => {
    const id = randomUUID()
    const m = memory(id)
    await putObject(m.storagePath)
    await register(m, (await currentRow()).state.memoryEpoch)
    const upd = (await db.query<{ r: RpcResult }>('select public.update_memory_description($1, $2, $3, $4) as r', [adventureId, id, '  Ganaste  ', 'participant'])).rows[0].r
    expect((upd.memory as { description: string }).description).toBe('Ganaste')
    const del = (await db.query<{ r: RpcResult }>('select public.delete_memory($1, $2, $3) as r', [adventureId, id, 'admin'])).rows[0].r
    expect(del.paths).toEqual([m.storagePath]) // la miniatura no existía en Storage
    const again = (await db.query<{ r: RpcResult }>('select public.delete_memory($1, $2, $3) as r', [adventureId, id, 'admin'])).rows[0].r
    expect(again.paths).toEqual([])
  })

  it('detecta archivos huérfanos', async () => {
    const orphan = `${adventureId}/general/${randomUUID()}.jpg`
    await db.query(`insert into storage.objects (bucket_id, name, created_at) values ('birthday-memories', $1, now() - interval '1 hour')`, [orphan])
    const res = await db.query<{ r: string[] }>('select public.list_orphan_storage_paths($1) as r', [adventureId])
    expect(res.rows[0].r).toContain(orphan)
  })
})
