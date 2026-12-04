/**
 * Reglas de negocio y transiciones de la aventura (reductor puro).
 *
 * ⚠️ PostgreSQL ejecuta las MISMAS reglas en public.udpt_transition()
 * (supabase/migrations/20261202000200_rpc.sql). El servidor es la autoridad;
 * este reductor se usa para habilitar la UI, validar antes de enviar, el modo
 * demostración y las pruebas. src/tests/sqlParity.test.ts verifica que ambos
 * produzcan el mismo estado para los mismos escenarios.
 */
import {
  ACTIVITY_IDS,
  CHAPTER_IDS,
  FIXED_ACTIVITY_IDS,
  FOOD_OPTION_IDS,
  GIFT_IDS,
  HOME_ACTIVITY_IDS,
  MYSTERY_CARD_COUNT,
  OUTDOOR_OPTION_IDS,
  type ActivityId,
  type ActivityStatus,
  type AdventureAction,
  type AdventureState,
  type ChapterId,
  type ChapterStatus,
  type DomainErrorCode,
  type FoodOptionId,
  type GiftId,
  type HomeActivityId,
  type MysteryState,
  type OutdoorOptionId,
} from '../types/adventure'
import { createInitialMystery, createInitialState } from './initialState'
import { parseAdventureState } from './stateSchema'

export class DomainError extends Error {
  readonly code: DomainErrorCode
  constructor(code: DomainErrorCode, message: string) {
    super(message)
    this.name = 'DomainError'
    this.code = code
  }
}

export interface TransitionContext {
  /** Marca de tiempo ISO del servidor (o local en modo demo/pruebas). */
  now: string
  /** Baraja las opciones exteriores. Por defecto Fisher-Yates con Math.random. */
  shuffle?: (ids: OutdoorOptionId[]) => OutdoorOptionId[]
  /** Elige la actividad de casa sorteada entre las pendientes. Por defecto Math.random. */
  pickHome?: (pending: HomeActivityId[]) => HomeActivityId
}

// ───────────────────────── Relaciones estáticas (contrato con SQL) ─────────────────────────

export const CHAPTER_ACTIVITIES: Record<ChapterId, ActivityId[]> = {
  welcome: [],
  breakfast: ['breakfast'],
  home: [...HOME_ACTIVITY_IDS],
  outdoor: ['outdoor'],
  lunch: ['lunch'],
  dessert: ['dessert'],
  final: ['final'],
}

export const HOME_GIFTS: Record<HomeActivityId, GiftId> = {
  'ping-pong': 'board-game',
  massage: 'crocs',
  'mario-kart': 'mario-keychain',
}

export function chapterOfActivity(activityId: ActivityId): ChapterId {
  if ((HOME_ACTIVITY_IDS as readonly string[]).includes(activityId)) return 'home'
  return activityId as ChapterId
}

export function nextChapter(chapterId: ChapterId): ChapterId | null {
  const i = CHAPTER_IDS.indexOf(chapterId)
  return i >= 0 && i < CHAPTER_IDS.length - 1 ? CHAPTER_IDS[i + 1] : null
}

export const isDoneStatus = (s: ChapterStatus | ActivityStatus): boolean => s === 'COMPLETED' || s === 'SKIPPED'
export const isAccessibleStatus = (s: ChapterStatus): boolean => s === 'AVAILABLE' || s === 'IN_PROGRESS'

export function fisherYates<T>(items: readonly T[], random: () => number = Math.random): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

// ───────────────────────── Utilidades internas ─────────────────────────

const fail = (code: DomainErrorCode, message: string): never => {
  throw new DomainError(code, message)
}

const includes = <T extends string>(list: readonly T[], value: unknown): value is T =>
  typeof value === 'string' && (list as readonly string[]).includes(value)

function requireStarted(s: AdventureState) {
  if (!s.started) fail('NOT_STARTED', 'La aventura todavía no comienza.')
}

function requireAccessible(s: AdventureState, chapterId: ChapterId) {
  const status = s.chapters[chapterId].status
  if (isDoneStatus(status)) fail('ALREADY_DONE', 'Este capítulo ya terminó.')
  if (!isAccessibleStatus(status)) fail('CHAPTER_LOCKED', 'Este capítulo todavía está bloqueado.')
}

function requireNoCurrentActivity(s: AdventureState, except?: ActivityId) {
  if (s.currentActivityId && s.currentActivityId !== except) {
    fail('ACTIVITY_IN_PROGRESS', 'Primero terminemos la actividad en curso.')
  }
}

function available(w: { granted: number; used: number }) {
  return Math.max(0, w.granted - w.used)
}

function markChapterInProgress(s: AdventureState, chapterId: ChapterId) {
  if (s.chapters[chapterId].status === 'AVAILABLE') s.chapters[chapterId].status = 'IN_PROGRESS'
}

function makeChapterAvailable(s: AdventureState, chapterId: ChapterId, ctx: TransitionContext) {
  if (s.chapters[chapterId].status === 'LOCKED') s.chapters[chapterId].status = 'AVAILABLE'
  for (const a of CHAPTER_ACTIVITIES[chapterId]) {
    if (s.activities[a].status === 'LOCKED') s.activities[a].status = 'AVAILABLE'
  }
  if (chapterId === 'outdoor' && s.outdoor.deck.length === 0) {
    const shuffle = ctx.shuffle ?? ((ids: OutdoorOptionId[]) => fisherYates(ids))
    s.outdoor.deck = shuffle([...OUTDOOR_OPTION_IDS])
  }
}

/** Si el capítulo actual ya terminó, apunta al primer capítulo pendiente. */
function recomputeCurrentChapter(s: AdventureState) {
  if (!isDoneStatus(s.chapters[s.currentChapterId].status)) return
  const pending = CHAPTER_IDS.find((c) => !isDoneStatus(s.chapters[c].status))
  s.currentChapterId = pending ?? 'final'
}

function completeChapter(s: AdventureState, chapterId: ChapterId, status: 'COMPLETED' | 'SKIPPED', ctx: TransitionContext) {
  s.chapters[chapterId] = { status, completedAt: ctx.now }
  const next = nextChapter(chapterId)
  if (next) makeChapterAvailable(s, next, ctx)
  if (chapterId === 'final' && !s.finished) {
    s.finished = true
    s.finishedAt = ctx.now
  }
  recomputeCurrentChapter(s)
}

function unlockGift(s: AdventureState, giftId: GiftId, ctx: TransitionContext) {
  const g = s.gifts[giftId]
  if (g.status === 'LOCKED') s.gifts[giftId] = { status: 'UNLOCKED', unlockedAt: ctx.now, receivedAt: null }
}

function startActivity(s: AdventureState, activityId: ActivityId, ctx: TransitionContext) {
  const a = s.activities[activityId]
  a.status = 'IN_PROGRESS'
  a.startedAt = a.startedAt ?? ctx.now
  s.currentActivityId = activityId
  const chapterId = chapterOfActivity(activityId)
  markChapterInProgress(s, chapterId)
  s.currentChapterId = chapterId
}

function finalizeActivity(s: AdventureState, activityId: ActivityId, status: 'COMPLETED' | 'SKIPPED', ctx: TransitionContext) {
  const a = s.activities[activityId]
  a.status = status
  a.completedAt = ctx.now
  if (s.currentActivityId === activityId) s.currentActivityId = null

  const chapterId = chapterOfActivity(activityId)
  if (chapterId === 'home') {
    const homeId = activityId as HomeActivityId
    if (status === 'COMPLETED') {
      if (!s.home.order.includes(homeId)) s.home.order.push(homeId)
      unlockGift(s, HOME_GIFTS[homeId], ctx)
    }
  }
  const chapterActivities = CHAPTER_ACTIVITIES[chapterId]
  const allDone = chapterActivities.every((id) => isDoneStatus(s.activities[id].status))
  if (allDone && !isDoneStatus(s.chapters[chapterId].status)) {
    const allSkipped = chapterActivities.every((id) => s.activities[id].status === 'SKIPPED')
    completeChapter(s, chapterId, allSkipped ? 'SKIPPED' : 'COMPLETED', ctx)
  }
}

const isCardIndex = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < MYSTERY_CARD_COUNT

/** Completa `mystery` en estados creados antes de las tarjetas misteriosas. */
function ensureMystery(s: AdventureState): MysteryState {
  if (!s.mystery) s.mystery = createInitialMystery()
  return s.mystery
}

/** Actividades de casa que todavía pueden sortearse (ni terminadas ni en curso). */
export function pendingHomeActivities(s: AdventureState): HomeActivityId[] {
  return HOME_ACTIVITY_IDS.filter((id) => {
    const st = s.activities[id].status
    return !isDoneStatus(st) && st !== 'IN_PROGRESS'
  })
}

function addUnique<T>(list: T[], value: T) {
  if (!list.includes(value)) list.push(value)
}

function cleanText(value: unknown, max: number): string {
  if (value === undefined || value === null) return ''
  if (typeof value !== 'string') fail('INVALID_ACTION', 'Texto inválido.')
  const trimmed = (value as string).trim()
  if (trimmed.length > max) fail('INVALID_ACTION', `El texto supera ${max} caracteres.`)
  return trimmed
}

// ───────────────────────── Reductor ─────────────────────────

/**
 * Aplica una acción y devuelve un estado NUEVO. Lanza DomainError si la
 * transición no es válida. Nunca muta `state`.
 */
export function applyAction(state: AdventureState, action: AdventureAction, ctx: TransitionContext): AdventureState {
  const s: AdventureState = structuredClone(state)
  const a = action as AdventureAction & Record<string, unknown>

  switch (action.type) {
    case 'START_ADVENTURE': {
      if (s.started) fail('ALREADY_DONE', 'La aventura ya había comenzado.')
      s.started = true
      s.startedAt = ctx.now
      s.gifts.flowers = { status: 'RECEIVED', unlockedAt: ctx.now, receivedAt: ctx.now }
      addUnique(s.receivedGiftOrder, 'flowers')
      completeChapter(s, 'welcome', 'COMPLETED', ctx)
      return s
    }

    case 'REVEAL_FIXED_ACTIVITY': {
      requireStarted(s)
      if (!includes(FIXED_ACTIVITY_IDS, a.activityId)) fail('INVALID_ACTION', 'Actividad desconocida.')
      const id = action.activityId
      const chapterId = chapterOfActivity(id)
      requireAccessible(s, chapterId)
      const status = s.activities[id].status
      if (status === 'IN_PROGRESS' || isDoneStatus(status)) fail('ALREADY_DONE', 'Esta sorpresa ya se reveló.')
      requireNoCurrentActivity(s)
      startActivity(s, id, ctx)
      if (id === 'final') unlockGift(s, 'final-gift', ctx)
      // Tarjeta misteriosa elegida (opcional; se valida al final igual que en SQL).
      if (a.cardIndex !== undefined && a.cardIndex !== null) {
        if ((id !== 'breakfast' && id !== 'dessert') || !isCardIndex(a.cardIndex)) fail('INVALID_ACTION', 'Tarjeta inválida.')
        ensureMystery(s)[id === 'breakfast' ? 'breakfastCard' : 'dessertCard'] = a.cardIndex as number
      }
      return s
    }

    case 'DRAW_HOME_ACTIVITY': {
      requireStarted(s)
      if (!isCardIndex(a.cardIndex)) fail('INVALID_ACTION', 'Tarjeta inválida.')
      requireAccessible(s, 'home')
      requireNoCurrentActivity(s)
      const pending = pendingHomeActivities(s)
      if (pending.length === 0) fail('ALREADY_DONE', 'Las tres aventuras ya se descubrieron.')
      const pick = ctx.pickHome ?? ((ids: HomeActivityId[]) => ids[Math.floor(Math.random() * ids.length)])
      const id = pick(pending)
      if (!pending.includes(id)) fail('INVALID_STATE', 'Sorteo inválido.')
      const round = HOME_ACTIVITY_IDS.filter((x) => isDoneStatus(s.activities[x].status)).length + 1
      startActivity(s, id, ctx)
      ensureMystery(s).homeRounds.push({ round, cardIndex: action.cardIndex, activityId: id, revealedAt: ctx.now })
      return s
    }

    case 'SELECT_HOME_ACTIVITY': {
      requireStarted(s)
      if (!includes(HOME_ACTIVITY_IDS, a.activityId)) fail('INVALID_ACTION', 'Actividad desconocida.')
      const id = action.activityId
      requireAccessible(s, 'home')
      const status = s.activities[id].status
      if (status === 'IN_PROGRESS' || isDoneStatus(status)) fail('ALREADY_DONE', 'Esta aventura ya se eligió.')
      requireNoCurrentActivity(s)
      startActivity(s, id, ctx)
      return s
    }

    case 'COMPLETE_ACTIVITY': {
      requireStarted(s)
      if (!includes(ACTIVITY_IDS, a.activityId)) fail('INVALID_ACTION', 'Actividad desconocida.')
      const id = action.activityId
      const status = s.activities[id].status
      if (isDoneStatus(status)) fail('ALREADY_DONE', 'Esta actividad ya terminó.')
      if (status !== 'IN_PROGRESS') fail('INVALID_TRANSITION', 'Esta actividad no está en curso.')
      if (id === 'final' && s.gifts['final-gift'].status !== 'RECEIVED') {
        fail('GIFT_NOT_RECEIVED', 'Primero recibe tu última sorpresa.')
      }
      finalizeActivity(s, id, 'COMPLETED', ctx)
      return s
    }

    case 'REVEAL_RANDOM_CARD': {
      requireStarted(s)
      requireAccessible(s, 'outdoor')
      if (s.outdoor.confirmed) fail('ALREADY_DONE', 'La aventura exterior ya está decidida.')
      if (s.outdoor.deck.length === 0) makeChapterAvailable(s, 'outdoor', ctx)
      const index = a.index
      if (typeof index !== 'number' || !Number.isInteger(index) || index < 0 || index >= s.outdoor.deck.length) {
        fail('INVALID_ACTION', 'Carta inválida.')
      }
      const optionId = s.outdoor.deck[index as number]
      if (s.disabledActivities.includes(optionId)) fail('OPTION_DISABLED', 'Esta aventura no está disponible.')
      if (!s.outdoor.revealed.includes(optionId)) {
        const enabledRevealed = s.outdoor.revealed.filter((id) => !s.disabledActivities.includes(id))
        if (enabledRevealed.length > 0) {
          if (available(s.outdoor.wildcards) <= 0) fail('NO_WILDCARDS', 'Ya no quedan comodines.')
          s.outdoor.wildcards.used += 1
        }
        s.outdoor.revealed.push(optionId)
      }
      s.outdoor.selected = optionId
      if (s.activities.outdoor.status === 'AVAILABLE') s.activities.outdoor.status = 'REVEALED'
      markChapterInProgress(s, 'outdoor')
      return s
    }

    case 'SELECT_REVEALED_OPTION':
    case 'CONFIRM_OUTDOOR_SELECTION': {
      requireStarted(s)
      if (!includes(OUTDOOR_OPTION_IDS, a.optionId)) fail('INVALID_ACTION', 'Opción desconocida.')
      const id = action.optionId
      requireAccessible(s, 'outdoor')
      if (s.outdoor.confirmed) fail('ALREADY_DONE', 'La aventura exterior ya está decidida.')
      if (!s.outdoor.revealed.includes(id)) fail('INVALID_TRANSITION', 'Esa carta todavía no se descubre.')
      if (s.disabledActivities.includes(id)) fail('OPTION_DISABLED', 'Esta aventura no está disponible.')
      s.outdoor.selected = id
      if (action.type === 'CONFIRM_OUTDOOR_SELECTION') {
        requireNoCurrentActivity(s)
        s.outdoor.confirmed = true
        startActivity(s, 'outdoor', ctx)
      }
      return s
    }

    case 'SELECT_FOOD':
    case 'CHANGE_FOOD_SELECTION':
    case 'CONFIRM_FOOD_SELECTION': {
      requireStarted(s)
      if (!includes(FOOD_OPTION_IDS, a.optionId)) fail('INVALID_ACTION', 'Opción desconocida.')
      const id = action.optionId
      requireAccessible(s, 'lunch')
      if (s.lunch.confirmed) fail('ALREADY_DONE', 'La comida ya está decidida.')
      if (s.disabledFoodOptions.includes(id)) fail('OPTION_DISABLED', 'Esa opción no está disponible.')
      const current = s.lunch.selected
      const currentDisabled = current !== null && s.disabledFoodOptions.includes(current)

      if (action.type === 'CONFIRM_FOOD_SELECTION') {
        if (current !== id) fail('INVALID_TRANSITION', 'La elección cambió; revísala de nuevo.')
        requireNoCurrentActivity(s)
        s.lunch.confirmed = true
        startActivity(s, 'lunch', ctx)
        return s
      }
      if (current === id) fail('ALREADY_DONE', 'Esa ya es tu elección.')
      if (action.type === 'SELECT_FOOD') {
        if (current !== null && !currentDisabled) fail('INVALID_TRANSITION', 'Para cambiar de opción usa tu comodín.')
      } else {
        if (current === null) fail('INVALID_TRANSITION', 'Primero elige una opción.')
        if (!currentDisabled) {
          if (available(s.lunch.wildcards) <= 0) fail('NO_WILDCARDS', 'Ya no quedan comodines.')
          s.lunch.wildcards.used += 1
        }
      }
      s.lunch.selected = id
      s.lunch.history.push(id)
      if (s.activities.lunch.status === 'AVAILABLE') s.activities.lunch.status = 'REVEALED'
      markChapterInProgress(s, 'lunch')
      return s
    }

    case 'RECEIVE_GIFT': {
      if (!includes(GIFT_IDS, a.giftId)) fail('INVALID_ACTION', 'Regalo desconocido.')
      const id = action.giftId
      const g = s.gifts[id]
      if (g.status === 'RECEIVED') fail('ALREADY_DONE', 'Este regalo ya se recibió.')
      if (g.status === 'LOCKED') fail('GIFT_LOCKED', 'Este regalo todavía está bloqueado.')
      s.gifts[id] = { status: 'RECEIVED', unlockedAt: g.unlockedAt ?? ctx.now, receivedAt: ctx.now }
      addUnique(s.receivedGiftOrder, id)
      return s
    }

    // ───────────── Administración ─────────────

    case 'ADMIN_SET_OPTION_ENABLED': {
      if (typeof a.enabled !== 'boolean') fail('INVALID_ACTION', 'Valor inválido.')
      if (a.kind === 'outdoor') {
        if (!includes(OUTDOOR_OPTION_IDS, a.optionId)) fail('INVALID_ACTION', 'Opción desconocida.')
        const id = a.optionId as OutdoorOptionId
        s.disabledActivities = a.enabled
          ? s.disabledActivities.filter((x) => x !== id)
          : s.disabledActivities.includes(id)
            ? s.disabledActivities
            : [...s.disabledActivities, id]
      } else if (a.kind === 'food') {
        if (!includes(FOOD_OPTION_IDS, a.optionId)) fail('INVALID_ACTION', 'Opción desconocida.')
        const id = a.optionId as FoodOptionId
        s.disabledFoodOptions = a.enabled
          ? s.disabledFoodOptions.filter((x) => x !== id)
          : s.disabledFoodOptions.includes(id)
            ? s.disabledFoodOptions
            : [...s.disabledFoodOptions, id]
      } else fail('INVALID_ACTION', 'Tipo inválido.')
      return s
    }

    case 'ADMIN_ADJUST_WILDCARDS': {
      const { grantedDelta, usedDelta } = a
      const validDelta = (n: unknown) => typeof n === 'number' && Number.isInteger(n) && Math.abs(n) <= 10
      if (!validDelta(grantedDelta) || !validDelta(usedDelta)) fail('INVALID_ACTION', 'Cantidad inválida.')
      if (a.pool !== 'outdoor' && a.pool !== 'lunch') fail('INVALID_ACTION', 'Tipo de comodín inválido.')
      const w = s[a.pool as 'outdoor' | 'lunch'].wildcards
      const granted = w.granted + (grantedDelta as number)
      const used = w.used + (usedDelta as number)
      if (granted < 0 || used < 0 || used > granted || granted > 20) {
        fail('INVALID_ACTION', 'Los comodines no pueden quedar negativos ni superar los otorgados.')
      }
      w.granted = granted
      w.used = used
      return s
    }

    case 'ADMIN_OVERRIDE_SELECTION': {
      requireStarted(s)
      if (typeof a.confirm !== 'boolean') fail('INVALID_ACTION', 'Valor inválido.')
      const isOutdoor = a.kind === 'outdoor'
      if (!isOutdoor && a.kind !== 'food') fail('INVALID_ACTION', 'Tipo inválido.')
      const slot: 'outdoor' | 'lunch' = isOutdoor ? 'outdoor' : 'lunch'
      if (isOutdoor ? !includes(OUTDOOR_OPTION_IDS, a.optionId) : !includes(FOOD_OPTION_IDS, a.optionId)) {
        fail('INVALID_ACTION', 'Opción desconocida.')
      }
      const disabled = isOutdoor
        ? s.disabledActivities.includes(a.optionId as OutdoorOptionId)
        : s.disabledFoodOptions.includes(a.optionId as FoodOptionId)
      if (disabled) fail('OPTION_DISABLED', 'Primero habilita esa opción.')
      const chapterStatus = s.chapters[slot].status
      const slotStatus = s.activities[slot].status
      if (chapterStatus === 'LOCKED') fail('CHAPTER_LOCKED', 'Primero desbloquea ese capítulo.')

      if (isOutdoor) {
        const id = a.optionId as OutdoorOptionId
        if (s.outdoor.deck.length === 0) makeChapterAvailable(s, 'outdoor', ctx)
        addUnique(s.outdoor.revealed, id)
        s.outdoor.selected = id
      } else {
        const id = a.optionId as FoodOptionId
        if (s.lunch.selected !== id) s.lunch.history.push(id)
        s.lunch.selected = id
      }
      const choice = isOutdoor ? s.outdoor : s.lunch

      if (isDoneStatus(slotStatus)) {
        // Corrección de un registro ya terminado: solo cambia la opción.
        choice.confirmed = true
        return s
      }
      if (a.confirm) {
        requireNoCurrentActivity(s, slot)
        choice.confirmed = true
        startActivity(s, slot, ctx)
      } else {
        choice.confirmed = false
        if (s.currentActivityId === slot) s.currentActivityId = null
        s.activities[slot].status = 'REVEALED'
        markChapterInProgress(s, slot)
      }
      return s
    }

    case 'ADMIN_REOPEN_SELECTION': {
      if (a.kind !== 'outdoor' && a.kind !== 'food') fail('INVALID_ACTION', 'Tipo inválido.')
      const slot: 'outdoor' | 'lunch' = a.kind === 'outdoor' ? 'outdoor' : 'lunch'
      const choice = slot === 'outdoor' ? s.outdoor : s.lunch
      if (isDoneStatus(s.activities[slot].status)) fail('ALREADY_DONE', 'Esa actividad ya terminó.')
      if (!choice.confirmed) fail('INVALID_TRANSITION', 'La elección no está confirmada.')
      choice.confirmed = false
      if (s.currentActivityId === slot) s.currentActivityId = null
      s.activities[slot].status = choice.selected ? 'REVEALED' : 'AVAILABLE'
      return s
    }

    case 'ADMIN_COMPLETE_ACTIVITY':
    case 'ADMIN_SKIP_ACTIVITY': {
      requireStarted(s)
      if (!includes(ACTIVITY_IDS, a.activityId)) fail('INVALID_ACTION', 'Actividad desconocida.')
      const id = action.activityId
      if (isDoneStatus(s.activities[id].status)) fail('ALREADY_DONE', 'Esta actividad ya terminó.')
      finalizeActivity(s, id, action.type === 'ADMIN_COMPLETE_ACTIVITY' ? 'COMPLETED' : 'SKIPPED', ctx)
      return s
    }

    case 'ADMIN_SET_CURRENT_CHAPTER': {
      requireStarted(s)
      if (!includes(CHAPTER_IDS, a.chapterId)) fail('INVALID_ACTION', 'Capítulo desconocido.')
      const id = action.chapterId
      if (isDoneStatus(s.chapters[id].status)) fail('ALREADY_DONE', 'Ese capítulo ya terminó.')
      makeChapterAvailable(s, id, ctx)
      s.currentChapterId = id
      return s
    }

    case 'ADMIN_SKIP_CHAPTER': {
      requireStarted(s)
      if (!includes(CHAPTER_IDS, a.chapterId) || a.chapterId === 'welcome') fail('INVALID_ACTION', 'Capítulo inválido.')
      const id = action.chapterId
      if (isDoneStatus(s.chapters[id].status)) fail('ALREADY_DONE', 'Ese capítulo ya terminó.')
      for (const act of CHAPTER_ACTIVITIES[id]) {
        if (!isDoneStatus(s.activities[act].status)) {
          s.activities[act].status = 'SKIPPED'
          s.activities[act].completedAt = ctx.now
          if (s.currentActivityId === act) s.currentActivityId = null
        }
      }
      completeChapter(s, id, 'SKIPPED', ctx)
      return s
    }

    case 'ADMIN_OVERRIDE_GIFT': {
      if (!includes(GIFT_IDS, a.giftId)) fail('INVALID_ACTION', 'Regalo desconocido.')
      if (a.status !== 'LOCKED' && a.status !== 'UNLOCKED' && a.status !== 'RECEIVED') fail('INVALID_ACTION', 'Estado inválido.')
      const id = action.giftId
      const g = s.gifts[id]
      if (a.status === 'LOCKED') {
        s.gifts[id] = { status: 'LOCKED', unlockedAt: null, receivedAt: null }
      } else if (a.status === 'UNLOCKED') {
        s.gifts[id] = { status: 'UNLOCKED', unlockedAt: g.unlockedAt ?? ctx.now, receivedAt: null }
      } else {
        s.gifts[id] = { status: 'RECEIVED', unlockedAt: g.unlockedAt ?? ctx.now, receivedAt: g.receivedAt ?? ctx.now }
      }
      s.receivedGiftOrder = s.receivedGiftOrder.filter((x) => x !== id)
      if (a.status === 'RECEIVED') s.receivedGiftOrder.push(id)
      return s
    }

    case 'ADMIN_UPDATE_SETTINGS': {
      if (typeof a.showHintsBeforeReveal !== 'boolean') fail('INVALID_ACTION', 'Valor inválido.')
      s.settings.showHintsBeforeReveal = action.showHintsBeforeReveal
      return s
    }

    case 'ADMIN_UPDATE_ACTIVITY_DETAILS': {
      if (!includes([...OUTDOOR_OPTION_IDS, ...FOOD_OPTION_IDS], a.optionId)) fail('INVALID_ACTION', 'Opción desconocida.')
      const d = (a.details ?? {}) as Record<string, unknown>
      if (typeof d !== 'object' || Array.isArray(d)) fail('INVALID_ACTION', 'Datos inválidos.')
      const mapsUrl = cleanText(d.mapsUrl, 500)
      if (mapsUrl && !/^https:\/\//.test(mapsUrl)) fail('INVALID_ACTION', 'El enlace debe comenzar con https://')
      s.settings.activityDetails[action.optionId] = {
        venue: cleanText(d.venue, 300),
        address: cleanText(d.address, 300),
        mapsUrl,
        notes: cleanText(d.notes, 1000),
      }
      return s
    }

    case 'ADMIN_RESET_PROGRESS': {
      const fresh = createInitialState()
      fresh.memoryEpoch = s.memoryEpoch
      fresh.settings = s.settings
      return fresh
    }

    case 'ADMIN_RESTORE_STATE': {
      const restored = parseAdventureState(a.state)
      if (!restored) fail('INVALID_STATE', 'El respaldo no tiene un formato válido.')
      const next = structuredClone(restored as AdventureState)
      next.memoryEpoch = s.memoryEpoch
      return next
    }

    default:
      return fail('INVALID_ACTION', 'Acción desconocida.')
  }
}

/** Devuelve el error de dominio si la acción no es válida, sin lanzar. */
export function validateAction(state: AdventureState, action: AdventureAction, now = new Date().toISOString()): DomainError | null {
  try {
    applyAction(state, action, { now, shuffle: (ids) => ids })
    return null
  } catch (e) {
    if (e instanceof DomainError) return e
    throw e
  }
}
