import type { AdventureAction, AdventureState, HomeActivityId } from '../types/adventure'

/** Un paso puede depender del estado (p. ej. del mazo barajado). */
export type Step = AdventureAction | ((s: AdventureState) => AdventureAction)

export const resolveStep = (step: Step, s: AdventureState): AdventureAction =>
  typeof step === 'function' ? step(s) : step

const giftFor = (id: HomeActivityId) => (id === 'ping-pong' ? 'board-game' : id === 'massage' ? 'crocs' : 'mario-keychain')

export const toOutdoor = (order: HomeActivityId[] = ['massage', 'mario-kart', 'ping-pong']): Step[] => [
  { type: 'START_ADVENTURE' },
  { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast' },
  { type: 'COMPLETE_ACTIVITY', activityId: 'breakfast' },
  ...order.flatMap((id): Step[] => [
    { type: 'SELECT_HOME_ACTIVITY', activityId: id },
    { type: 'COMPLETE_ACTIVITY', activityId: id },
    { type: 'RECEIVE_GIFT', giftId: giftFor(id) },
  ]),
]

/** Recorrido completo con errores intencionales intercalados (deben coincidir en TS y SQL). */
export const fullJourney: Step[] = [
  { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast' }, // NOT_STARTED
  { type: 'START_ADVENTURE' },
  { type: 'START_ADVENTURE' }, // ALREADY_DONE
  { type: 'SELECT_HOME_ACTIVITY', activityId: 'massage' }, // CHAPTER_LOCKED
  { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast' },
  { type: 'COMPLETE_ACTIVITY', activityId: 'breakfast' },
  { type: 'COMPLETE_ACTIVITY', activityId: 'breakfast' }, // ALREADY_DONE
  { type: 'SELECT_HOME_ACTIVITY', activityId: 'massage' },
  { type: 'SELECT_HOME_ACTIVITY', activityId: 'ping-pong' }, // ACTIVITY_IN_PROGRESS
  { type: 'RECEIVE_GIFT', giftId: 'crocs' }, // GIFT_LOCKED
  { type: 'COMPLETE_ACTIVITY', activityId: 'massage' },
  { type: 'RECEIVE_GIFT', giftId: 'crocs' },
  { type: 'RECEIVE_GIFT', giftId: 'crocs' }, // ALREADY_DONE
  { type: 'SELECT_HOME_ACTIVITY', activityId: 'mario-kart' },
  { type: 'COMPLETE_ACTIVITY', activityId: 'mario-kart' },
  { type: 'RECEIVE_GIFT', giftId: 'mario-keychain' },
  { type: 'SELECT_HOME_ACTIVITY', activityId: 'ping-pong' },
  { type: 'ADMIN_ADJUST_WILDCARDS', pool: 'outdoor', grantedDelta: 1, usedDelta: 0 },
  { type: 'COMPLETE_ACTIVITY', activityId: 'ping-pong' },
  { type: 'RECEIVE_GIFT', giftId: 'board-game' },
  { type: 'REVEAL_RANDOM_CARD', index: 7 }, // INVALID_ACTION
  { type: 'REVEAL_RANDOM_CARD', index: 0 }, // gratis
  { type: 'REVEAL_RANDOM_CARD', index: 0 }, // ya revelada: sin costo
  { type: 'REVEAL_RANDOM_CARD', index: 3 }, // comodín 1
  (s) => ({ type: 'ADMIN_SET_OPTION_ENABLED', kind: 'outdoor', optionId: s.outdoor.deck[2], enabled: false }),
  { type: 'REVEAL_RANDOM_CARD', index: 2 }, // OPTION_DISABLED
  { type: 'REVEAL_RANDOM_CARD', index: 1 }, // comodín 2
  { type: 'REVEAL_RANDOM_CARD', index: 4 }, // comodín 3 (otorgado por admin)
  (s) => ({ type: 'ADMIN_SET_OPTION_ENABLED', kind: 'outdoor', optionId: s.outdoor.deck[2], enabled: true }),
  { type: 'REVEAL_RANDOM_CARD', index: 2 }, // NO_WILDCARDS
  (s) => ({ type: 'SELECT_REVEALED_OPTION', optionId: s.outdoor.revealed[0] }),
  { type: 'ADMIN_UPDATE_SETTINGS', showHintsBeforeReveal: false },
  { type: 'ADMIN_UPDATE_ACTIVITY_DETAILS', optionId: 'bowling', details: { venue: ' Boliche ', mapsUrl: 'https://maps.example/x' } },
  { type: 'ADMIN_UPDATE_ACTIVITY_DETAILS', optionId: 'bowling', details: { mapsUrl: 'http://inseguro' } }, // INVALID_ACTION
  { type: 'SELECT_FOOD', optionId: 'pizza' }, // CHAPTER_LOCKED
  (s) => ({ type: 'CONFIRM_OUTDOOR_SELECTION', optionId: s.outdoor.revealed[1] }),
  { type: 'ADMIN_REOPEN_SELECTION', kind: 'outdoor' },
  (s) => ({ type: 'CONFIRM_OUTDOOR_SELECTION', optionId: s.outdoor.revealed[0] }),
  { type: 'COMPLETE_ACTIVITY', activityId: 'outdoor' },
  { type: 'ADMIN_SET_OPTION_ENABLED', kind: 'food', optionId: 'kfc', enabled: false },
  { type: 'SELECT_FOOD', optionId: 'kfc' }, // OPTION_DISABLED
  { type: 'SELECT_FOOD', optionId: 'pizza' },
  { type: 'SELECT_FOOD', optionId: 'sushi' }, // INVALID_TRANSITION (usar comodín)
  { type: 'CHANGE_FOOD_SELECTION', optionId: 'pizza' }, // ALREADY_DONE
  { type: 'CHANGE_FOOD_SELECTION', optionId: 'sushi' },
  { type: 'CHANGE_FOOD_SELECTION', optionId: 'wings' }, // NO_WILDCARDS
  { type: 'CONFIRM_FOOD_SELECTION', optionId: 'pizza' }, // INVALID_TRANSITION (cambió)
  { type: 'CONFIRM_FOOD_SELECTION', optionId: 'sushi' },
  { type: 'COMPLETE_ACTIVITY', activityId: 'lunch' },
  { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'dessert' },
  { type: 'COMPLETE_ACTIVITY', activityId: 'dessert' },
  { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'final' },
  { type: 'COMPLETE_ACTIVITY', activityId: 'final' }, // GIFT_NOT_RECEIVED
  { type: 'RECEIVE_GIFT', giftId: 'final-gift' },
  { type: 'COMPLETE_ACTIVITY', activityId: 'final' },
  { type: 'ADMIN_OVERRIDE_GIFT', giftId: 'crocs', status: 'UNLOCKED' },
  { type: 'ADMIN_OVERRIDE_GIFT', giftId: 'crocs', status: 'RECEIVED' },
  { type: 'ADMIN_OVERRIDE_SELECTION', kind: 'food', optionId: 'wings', confirm: true },
]

/** Acciones administrativas excepcionales. */
export const adminJourney: Step[] = [
  { type: 'ADMIN_SKIP_CHAPTER', chapterId: 'breakfast' }, // NOT_STARTED
  { type: 'START_ADVENTURE' },
  { type: 'ADMIN_SKIP_CHAPTER', chapterId: 'welcome' }, // INVALID_ACTION
  { type: 'ADMIN_SET_CURRENT_CHAPTER', chapterId: 'welcome' }, // ALREADY_DONE
  { type: 'ADMIN_SKIP_CHAPTER', chapterId: 'breakfast' },
  { type: 'SELECT_HOME_ACTIVITY', activityId: 'ping-pong' },
  { type: 'ADMIN_COMPLETE_ACTIVITY', activityId: 'ping-pong' },
  { type: 'ADMIN_SKIP_ACTIVITY', activityId: 'massage' },
  { type: 'ADMIN_SET_CURRENT_CHAPTER', chapterId: 'lunch' },
  { type: 'ADMIN_OVERRIDE_SELECTION', kind: 'food', optionId: 'pizza', confirm: false },
  { type: 'ADMIN_OVERRIDE_SELECTION', kind: 'outdoor', optionId: 'bowling', confirm: true }, // CHAPTER_LOCKED
  { type: 'ADMIN_ADJUST_WILDCARDS', pool: 'lunch', grantedDelta: -1, usedDelta: 0 },
  { type: 'ADMIN_ADJUST_WILDCARDS', pool: 'lunch', grantedDelta: -1, usedDelta: 0 }, // INVALID_ACTION (negativo)
  { type: 'ADMIN_ADJUST_WILDCARDS', pool: 'lunch', grantedDelta: 0, usedDelta: 1 }, // INVALID_ACTION (used > granted)
  { type: 'ADMIN_OVERRIDE_SELECTION', kind: 'food', optionId: 'sushi', confirm: true },
  { type: 'ADMIN_REOPEN_SELECTION', kind: 'food' },
  { type: 'ADMIN_SET_OPTION_ENABLED', kind: 'food', optionId: 'sushi', enabled: false },
  { type: 'SELECT_FOOD', optionId: 'wings' }, // gratis: la elegida quedó deshabilitada
  { type: 'ADMIN_SKIP_ACTIVITY', activityId: 'mario-kart' },
  { type: 'ADMIN_SKIP_CHAPTER', chapterId: 'outdoor' },
  { type: 'ADMIN_OVERRIDE_GIFT', giftId: 'final-gift', status: 'RECEIVED' },
  { type: 'ADMIN_OVERRIDE_GIFT', giftId: 'board-game', status: 'LOCKED' },
  { type: 'ADMIN_RESET_PROGRESS' },
  { type: 'START_ADVENTURE' },
]

/** Tarjetas misteriosas: desayuno, tres rondas sorteadas en casa y postre (con errores intercalados). */
export const mysteryJourney: Step[] = [
  { type: 'DRAW_HOME_ACTIVITY', cardIndex: 0 }, // NOT_STARTED
  { type: 'START_ADVENTURE' },
  { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast', cardIndex: 3 }, // INVALID_ACTION (fuera de rango)
  { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast', cardIndex: 2 },
  { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast', cardIndex: 0 }, // ALREADY_DONE (no se repite)
  { type: 'DRAW_HOME_ACTIVITY', cardIndex: 1 }, // CHAPTER_LOCKED
  { type: 'COMPLETE_ACTIVITY', activityId: 'breakfast' },
  { type: 'DRAW_HOME_ACTIVITY', cardIndex: -1 }, // INVALID_ACTION
  { type: 'DRAW_HOME_ACTIVITY', cardIndex: 1.5 }, // INVALID_ACTION
  { type: 'DRAW_HOME_ACTIVITY', cardIndex: 1 }, // ronda 1
  { type: 'DRAW_HOME_ACTIVITY', cardIndex: 2 }, // ACTIVITY_IN_PROGRESS (pulsación doble / otro teléfono)
  (s) => ({ type: 'COMPLETE_ACTIVITY', activityId: s.currentActivityId! }),
  (s) => ({ type: 'RECEIVE_GIFT', giftId: giftFor(s.home.order[0]) }),
  { type: 'DRAW_HOME_ACTIVITY', cardIndex: 0 }, // ronda 2
  (s) => ({ type: 'COMPLETE_ACTIVITY', activityId: s.currentActivityId! }),
  (s) => ({ type: 'RECEIVE_GIFT', giftId: giftFor(s.home.order[1]) }),
  { type: 'DRAW_HOME_ACTIVITY', cardIndex: 2 }, // ronda 3: única pendiente
  (s) => ({ type: 'COMPLETE_ACTIVITY', activityId: s.currentActivityId! }),
  (s) => ({ type: 'RECEIVE_GIFT', giftId: giftFor(s.home.order[2]) }),
  { type: 'DRAW_HOME_ACTIVITY', cardIndex: 0 }, // ALREADY_DONE (capítulo terminado)
  { type: 'ADMIN_SKIP_CHAPTER', chapterId: 'outdoor' },
  { type: 'ADMIN_SKIP_CHAPTER', chapterId: 'lunch' },
  { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'dessert', cardIndex: 1 },
  { type: 'COMPLETE_ACTIVITY', activityId: 'dessert' },
  { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'final', cardIndex: 0 }, // INVALID_ACTION (el final no usa tarjetas)
  { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'final' },
]

/** Rondas con intervención administrativa: omitir la actividad sorteada y seguir sorteando. */
export const mysteryAdminJourney: Step[] = [
  { type: 'START_ADVENTURE' },
  { type: 'REVEAL_FIXED_ACTIVITY', activityId: 'breakfast' }, // sin tarjeta (cliente anterior): sigue funcionando
  { type: 'COMPLETE_ACTIVITY', activityId: 'breakfast' },
  { type: 'DRAW_HOME_ACTIVITY', cardIndex: 2 },
  (s) => ({ type: 'ADMIN_SKIP_ACTIVITY', activityId: s.currentActivityId! }),
  { type: 'DRAW_HOME_ACTIVITY', cardIndex: 0 }, // ronda 2 (una omitida cuenta como terminada)
  (s) => ({ type: 'ADMIN_COMPLETE_ACTIVITY', activityId: s.currentActivityId! }),
  { type: 'SELECT_HOME_ACTIVITY', activityId: 'massage' }, // compatibilidad: elección directa
  { type: 'ADMIN_RESET_PROGRESS' },
  { type: 'START_ADVENTURE' },
]
