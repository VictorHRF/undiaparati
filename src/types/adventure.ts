/**
 * Tipos del dominio de «Un día para ti».
 *
 * Los IDENTIFICADORES de capítulos, actividades, opciones y regalos son parte
 * del contrato con PostgreSQL (ver supabase/migrations/*_rpc.sql). Cambiar un
 * nombre o un mensaje no requiere tocar SQL; cambiar un ID sí.
 */

export const CHAPTER_IDS = ['welcome', 'breakfast', 'home', 'outdoor', 'lunch', 'dessert', 'final'] as const
export type ChapterId = (typeof CHAPTER_IDS)[number]

export type ChapterType = 'WELCOME' | 'FIXED' | 'FREE_ORDER' | 'RANDOM' | 'CHOICE' | 'FINAL'

/** LOCKED → AVAILABLE → IN_PROGRESS → COMPLETED. SKIPPED solo por el administrador. */
export type ChapterStatus = 'LOCKED' | 'AVAILABLE' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED'

export const HOME_ACTIVITY_IDS = ['ping-pong', 'massage', 'mario-kart'] as const
export type HomeActivityId = (typeof HOME_ACTIVITY_IDS)[number]

/** «Ranuras» de actividad con progreso propio. La opción exterior y la comida elegidas viven en outdoor/lunch. */
export const ACTIVITY_IDS = ['breakfast', ...HOME_ACTIVITY_IDS, 'outdoor', 'lunch', 'dessert', 'final'] as const
export type ActivityId = (typeof ACTIVITY_IDS)[number]

export const FIXED_ACTIVITY_IDS = ['breakfast', 'dessert', 'final'] as const
export type FixedActivityId = (typeof FIXED_ACTIVITY_IDS)[number]

/**
 * LOCKED / AVAILABLE / REVEALED (hay una opción a la vista sin confirmar) /
 * CONFIRMED (reservado; las confirmaciones pasan directo a IN_PROGRESS) /
 * IN_PROGRESS / COMPLETED / SKIPPED.
 */
export type ActivityStatus = 'LOCKED' | 'AVAILABLE' | 'REVEALED' | 'CONFIRMED' | 'IN_PROGRESS' | 'COMPLETED' | 'SKIPPED'

export const OUTDOOR_OPTION_IDS = ['bowling', 'go-karts', 'park-bike', 'mini-golf', 'board-games'] as const
export type OutdoorOptionId = (typeof OUTDOOR_OPTION_IDS)[number]

export const FOOD_OPTION_IDS = ['pizza', 'sushi', 'kfc', 'carls-jr', 'wings'] as const
export type FoodOptionId = (typeof FOOD_OPTION_IDS)[number]

export type OptionId = OutdoorOptionId | FoodOptionId
export type OptionKind = 'outdoor' | 'food'

export const GIFT_IDS = ['flowers', 'board-game', 'crocs', 'mario-keychain', 'final-gift'] as const
export type GiftId = (typeof GIFT_IDS)[number]
export type GiftStatus = 'LOCKED' | 'UNLOCKED' | 'RECEIVED'

export type WildcardPool = 'outdoor' | 'lunch'

/** Número de tarjetas misteriosas por selección (desayuno, rondas en casa, postre). */
export const MYSTERY_CARD_COUNT = 3

// ───────────────────────── Estado dinámico (JSONB) ─────────────────────────

export interface ChapterProgress {
  status: ChapterStatus
  completedAt: string | null
}

export interface ActivityProgress {
  status: ActivityStatus
  startedAt: string | null
  completedAt: string | null
}

export interface WildcardState {
  granted: number
  used: number
}

export interface RandomDeckState {
  /** Orden barajado de las cinco opciones; se genera una sola vez. */
  deck: OutdoorOptionId[]
  /** Opciones descubiertas, en orden de descubrimiento. */
  revealed: OutdoorOptionId[]
  selected: OutdoorOptionId | null
  confirmed: boolean
  wildcards: WildcardState
}

export interface FoodChoiceState {
  selected: FoodOptionId | null
  confirmed: boolean
  /** Historial de opciones elegidas (incluye cambios con comodín). */
  history: FoodOptionId[]
  wildcards: WildcardState
}

/** Una ronda del capítulo en casa: tarjeta elegida y actividad sorteada por el servidor. */
export interface HomeRoundRecord {
  /** 1, 2 o 3 (actividades de casa ya terminadas + 1 al momento del sorteo). */
  round: number
  cardIndex: number
  activityId: HomeActivityId
  revealedAt: string | null
}

/**
 * Tarjetas misteriosas elegidas. Opcional: los estados creados antes de esta
 * función no lo tienen y se completa la primera vez que se usa.
 */
export interface MysteryState {
  breakfastCard: number | null
  dessertCard: number | null
  /** Orden real de las rondas en casa. */
  homeRounds: HomeRoundRecord[]
}

export interface GiftProgress {
  status: GiftStatus
  unlockedAt: string | null
  receivedAt: string | null
}

export interface ActivityDetailsOverride {
  venue?: string
  address?: string
  mapsUrl?: string
  notes?: string
}

export interface OrganizerSettings {
  /** Nivel de misterio: mostrar las pistas en las cartas antes de revelarlas. */
  showHintsBeforeReveal: boolean
  /** Datos editables desde /admin para opciones exteriores y de comida. */
  activityDetails: Partial<Record<OptionId, ActivityDetailsOverride>>
}

export interface AdventureState {
  schemaVersion: 1
  started: boolean
  startedAt: string | null
  finished: boolean
  finishedAt: string | null
  currentChapterId: ChapterId
  chapters: Record<ChapterId, ChapterProgress>
  activities: Record<ActivityId, ActivityProgress>
  /** Solo una actividad puede estar IN_PROGRESS. */
  currentActivityId: ActivityId | null
  home: { order: HomeActivityId[] }
  outdoor: RandomDeckState
  lunch: FoodChoiceState
  gifts: Record<GiftId, GiftProgress>
  receivedGiftOrder: GiftId[]
  disabledActivities: OutdoorOptionId[]
  disabledFoodOptions: FoodOptionId[]
  settings: OrganizerSettings
  /** Se incrementa con el reinicio completo; invalida fotos pendientes antiguas. */
  memoryEpoch: number
  /** Tarjetas misteriosas (desayuno, rondas en casa y postre). */
  mystery?: MysteryState
}

// ───────────────────────── Acciones ─────────────────────────

export type ActionSource = 'participant' | 'admin'

export type AdventureAction =
  | { type: 'START_ADVENTURE' }
  | { type: 'REVEAL_FIXED_ACTIVITY'; activityId: FixedActivityId; /** Solo desayuno y postre (0–2). */ cardIndex?: number }
  /** Elección directa (compatibilidad); la cumpleañera usa DRAW_HOME_ACTIVITY. */
  | { type: 'SELECT_HOME_ACTIVITY'; activityId: HomeActivityId }
  /** Sortea en el servidor una actividad pendiente de casa al elegir una tarjeta. */
  | { type: 'DRAW_HOME_ACTIVITY'; cardIndex: number }
  | { type: 'COMPLETE_ACTIVITY'; activityId: ActivityId }
  | { type: 'REVEAL_RANDOM_CARD'; index: number }
  | { type: 'SELECT_REVEALED_OPTION'; optionId: OutdoorOptionId }
  | { type: 'CONFIRM_OUTDOOR_SELECTION'; optionId: OutdoorOptionId }
  | { type: 'SELECT_FOOD'; optionId: FoodOptionId }
  | { type: 'CHANGE_FOOD_SELECTION'; optionId: FoodOptionId }
  | { type: 'CONFIRM_FOOD_SELECTION'; optionId: FoodOptionId }
  | { type: 'RECEIVE_GIFT'; giftId: GiftId }
  | { type: 'ADMIN_SET_OPTION_ENABLED'; kind: OptionKind; optionId: OptionId; enabled: boolean }
  | { type: 'ADMIN_ADJUST_WILDCARDS'; pool: WildcardPool; grantedDelta: number; usedDelta: number }
  | { type: 'ADMIN_OVERRIDE_SELECTION'; kind: OptionKind; optionId: OptionId; confirm: boolean }
  | { type: 'ADMIN_REOPEN_SELECTION'; kind: OptionKind }
  | { type: 'ADMIN_COMPLETE_ACTIVITY'; activityId: ActivityId }
  | { type: 'ADMIN_SKIP_ACTIVITY'; activityId: ActivityId }
  | { type: 'ADMIN_SET_CURRENT_CHAPTER'; chapterId: ChapterId }
  | { type: 'ADMIN_SKIP_CHAPTER'; chapterId: ChapterId }
  | { type: 'ADMIN_OVERRIDE_GIFT'; giftId: GiftId; status: GiftStatus }
  | { type: 'ADMIN_UPDATE_SETTINGS'; showHintsBeforeReveal: boolean }
  | { type: 'ADMIN_UPDATE_ACTIVITY_DETAILS'; optionId: OptionId; details: ActivityDetailsOverride }
  | { type: 'ADMIN_RESET_PROGRESS' }
  | { type: 'ADMIN_RESTORE_STATE'; state: AdventureState }

export type AdventureActionType = AdventureAction['type']

/** Códigos de error compartidos por el reductor TS y PostgreSQL. */
export type DomainErrorCode =
  | 'INVALID_ACTION'
  | 'INVALID_TRANSITION'
  | 'ALREADY_DONE'
  | 'NOT_STARTED'
  | 'CHAPTER_LOCKED'
  | 'ACTIVITY_IN_PROGRESS'
  | 'OPTION_DISABLED'
  | 'NO_WILDCARDS'
  | 'GIFT_LOCKED'
  | 'GIFT_NOT_RECEIVED'
  | 'INVALID_STATE'

export type ServerErrorCode =
  | DomainErrorCode
  | 'VERSION_CONFLICT'
  | 'NOT_FOUND'
  | 'STALE_EPOCH'
  | 'FILE_MISSING'
  | 'CONFIRMATION_REQUIRED'

// ───────────────────────── Registros de la base de datos ─────────────────────────

export interface Adventure {
  id: string
  title: string
  recipient: string
  eventDate: string
  isTest: boolean
  createdAt: string
  updatedAt: string
}

export interface AdventureSnapshot {
  adventure: Adventure
  state: AdventureState
  version: number
  updatedAt: string
}

export interface AdventureEvent {
  id: string
  adventureId: string
  actionId: string
  eventType: string
  payload: Record<string, unknown>
  source: ActionSource | 'system'
  stateVersion: number | null
  createdAt: string
}

export type SyncStatus = 'loading' | 'synced' | 'saving' | 'reconnecting' | 'offline' | 'error'
