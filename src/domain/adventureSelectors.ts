import { chapters, chapterById } from '../config/chapters'
import { foodOptions, outdoorOptions, homeActivities, activityLabels, type OptionConfig } from '../config/activities'
import { gifts as giftConfig } from '../config/gifts'
import {
  CHAPTER_IDS,
  FOOD_OPTION_IDS,
  GIFT_IDS,
  HOME_ACTIVITY_IDS,
  OUTDOOR_OPTION_IDS,
  type ActivityDetailsOverride,
  type ActivityId,
  type AdventureState,
  type ChapterId,
  type FoodOptionId,
  type GiftId,
  type HomeActivityId,
  type OptionId,
  type OutdoorOptionId,
  type WildcardPool,
} from '../types/adventure'
import { HOME_GIFTS, isAccessibleStatus, isDoneStatus, pendingHomeActivities } from './adventureRules'
import { breakfastCards, dessertCards, homeCardsForRound } from '../config/mysteryCards'

export const wildcardsAvailable = (s: AdventureState, pool: WildcardPool) =>
  Math.max(0, s[pool].wildcards.granted - s[pool].wildcards.used)

export const completedChapterCount = (s: AdventureState) =>
  CHAPTER_IDS.filter((c) => isDoneStatus(s.chapters[c].status)).length

export const progressPercent = (s: AdventureState) => Math.round((completedChapterCount(s) / CHAPTER_IDS.length) * 100)

export const receivedGiftCount = (s: AdventureState) => GIFT_IDS.filter((g) => s.gifts[g].status === 'RECEIVED').length

export const isChapterAccessible = (s: AdventureState, c: ChapterId) =>
  isAccessibleStatus(s.chapters[c].status) || isDoneStatus(s.chapters[c].status)

export function homeProgress(s: AdventureState) {
  const completed = HOME_ACTIVITY_IDS.filter((a) => isDoneStatus(s.activities[a].status)).length
  const giftsReceived = HOME_ACTIVITY_IDS.filter((a) => s.gifts[HOME_GIFTS[a]].status === 'RECEIVED').length
  return { completed, total: HOME_ACTIVITY_IDS.length, giftsReceived }
}

/** Regalo desbloqueado pendiente de recibir (para recuperar el flujo tras recargar). */
export function pendingGift(s: AdventureState, among: readonly GiftId[] = GIFT_IDS): GiftId | null {
  return among.find((g) => s.gifts[g].status === 'UNLOCKED') ?? null
}

// ───────────── Tarjetas misteriosas (desayuno, casa, postre) ─────────────

export interface HomeRoundView {
  round: number
  cardIndex: number
  cardTitle: string
  activityId: HomeActivityId
  status: AdventureState['activities'][ActivityId]['status']
  giftId: GiftId
  giftStatus: AdventureState['gifts'][GiftId]['status']
  revealedAt: string | null
}

/** Rondas del capítulo en casa para el administrador. */
export function homeRoundsView(s: AdventureState) {
  const rounds: HomeRoundView[] = (s.mystery?.homeRounds ?? []).map((r) => ({
    round: r.round,
    cardIndex: r.cardIndex,
    cardTitle: homeCardsForRound(r.round)[r.cardIndex]?.title ?? `Tarjeta ${r.cardIndex + 1}`,
    activityId: r.activityId,
    status: s.activities[r.activityId].status,
    giftId: HOME_GIFTS[r.activityId],
    giftStatus: s.gifts[HOME_GIFTS[r.activityId]].status,
    revealedAt: r.revealedAt,
  }))
  const done = HOME_ACTIVITY_IDS.filter((a) => isDoneStatus(s.activities[a].status)).length
  const current = HOME_ACTIVITY_IDS.find((a) => s.activities[a].status === 'IN_PROGRESS') ?? null
  const chapterDone = isDoneStatus(s.chapters.home.status)
  return {
    rounds,
    /** Ronda en juego (null si el capítulo terminó). */
    currentRound: chapterDone ? null : Math.min(done + 1, HOME_ACTIVITY_IDS.length),
    current,
    pending: pendingHomeActivities(s),
  }
}

/** Título de la tarjeta elegida en desayuno o postre (null si no se registró). */
export function fixedCardTitle(s: AdventureState, id: 'breakfast' | 'dessert'): string | null {
  const index = s.mystery?.[id === 'breakfast' ? 'breakfastCard' : 'dessertCard']
  if (index === null || index === undefined) return null
  return (id === 'breakfast' ? breakfastCards : dessertCards)[index]?.title ?? `Tarjeta ${index + 1}`
}

// ───────────── Cartas misteriosas ─────────────

export interface DeckCard {
  index: number
  optionId: OutdoorOptionId
  revealed: boolean
  disabled: boolean
}

/** Cartas que se muestran: el mazo persistido sin las opciones deshabilitadas que no se habían revelado. */
export function visibleDeck(s: AdventureState): DeckCard[] {
  return s.outdoor.deck
    .map((optionId, index) => ({
      index,
      optionId,
      revealed: s.outdoor.revealed.includes(optionId),
      disabled: s.disabledActivities.includes(optionId),
    }))
    .filter((c) => !c.disabled || c.revealed)
}

export const enabledOutdoorCount = (s: AdventureState) =>
  OUTDOOR_OPTION_IDS.filter((id) => !s.disabledActivities.includes(id)).length

export const enabledFoodCount = (s: AdventureState) =>
  FOOD_OPTION_IDS.filter((id) => !s.disabledFoodOptions.includes(id)).length

/** Costo en comodines de descubrir una carta nueva (0 = gratis). */
export function revealCost(s: AdventureState): 0 | 1 {
  const enabledRevealed = s.outdoor.revealed.filter((id) => !s.disabledActivities.includes(id))
  return enabledRevealed.length > 0 ? 1 : 0
}

export function canRevealNewCard(s: AdventureState): boolean {
  const hidden = visibleDeck(s).some((c) => !c.revealed && !c.disabled)
  return hidden && (revealCost(s) === 0 || wildcardsAvailable(s, 'outdoor') > 0)
}

export function canChangeFood(s: AdventureState): boolean {
  const sel = s.lunch.selected
  if (sel && s.disabledFoodOptions.includes(sel)) return true
  return wildcardsAvailable(s, 'lunch') > 0
}

// ───────────── Detalles combinando configuración estática + ajustes del admin ─────────────

export interface ResolvedOption<Id extends string> extends OptionConfig<Id> {
  disabled: boolean
}

export function resolveOption<Id extends OptionId>(s: AdventureState | null, base: OptionConfig<Id>): ResolvedOption<Id> {
  const override: ActivityDetailsOverride = s?.settings.activityDetails[base.id] ?? {}
  const pick = (v: string | undefined, fallback: string | null) => (v && v.trim() ? v : fallback)
  const disabled = s
    ? (OUTDOOR_OPTION_IDS as readonly string[]).includes(base.id)
      ? s.disabledActivities.includes(base.id as OutdoorOptionId)
      : s.disabledFoodOptions.includes(base.id as FoodOptionId)
    : false
  return {
    ...base,
    venue: pick(override.venue, base.venue),
    address: pick(override.address, base.address),
    mapsUrl: pick(override.mapsUrl, base.mapsUrl),
    notes: pick(override.notes, base.notes),
    disabled,
  }
}

export const outdoorOption = (s: AdventureState | null, id: OutdoorOptionId) => resolveOption(s, outdoorOptions[id])
export const foodOption = (s: AdventureState | null, id: FoodOptionId) => resolveOption(s, foodOptions[id])

// ───────────── Regalos ─────────────

export interface GiftSlotView {
  /** Número que se muestra (#1…#5) según el orden real. */
  number: number
  giftId: GiftId
  status: AdventureState['gifts'][GiftId]['status']
  receivedAt: string | null
  /** Posición en el orden de entrega real (1-based) o null si no se ha recibido. */
  deliveryOrder: number | null
}

/**
 * Colección en el orden real: flores primero, los tres regalos intermedios
 * según el orden en que se completaron/recibieron, y el regalo final al último.
 */
export function giftCollection(s: AdventureState): GiftSlotView[] {
  const middle: GiftId[] = []
  const pushUnique = (g: GiftId) => {
    if (!middle.includes(g)) middle.push(g)
  }
  for (const g of s.receivedGiftOrder) if (g !== 'flowers' && g !== 'final-gift') pushUnique(g)
  for (const a of s.home.order) pushUnique(HOME_GIFTS[a])
  for (const a of HOME_ACTIVITY_IDS) if (s.gifts[HOME_GIFTS[a]].status !== 'LOCKED') pushUnique(HOME_GIFTS[a])
  for (const a of HOME_ACTIVITY_IDS) pushUnique(HOME_GIFTS[a])
  const ordered: GiftId[] = ['flowers', ...middle, 'final-gift']
  return ordered.map((giftId, i) => {
    const g = s.gifts[giftId]
    const pos = s.receivedGiftOrder.indexOf(giftId)
    return {
      number: i + 1,
      giftId,
      status: g.status,
      receivedAt: g.receivedAt,
      deliveryOrder: pos >= 0 ? pos + 1 : null,
    }
  })
}

// ───────────── Resúmenes ─────────────

export function activityDisplayName(s: AdventureState, id: ActivityId): string {
  if (id === 'outdoor' && s.outdoor.selected) return outdoorOptions[s.outdoor.selected].name
  if (id === 'lunch' && s.lunch.selected) return `Comida: ${foodOptions[s.lunch.selected].name}`
  if ((HOME_ACTIVITY_IDS as readonly string[]).includes(id)) return homeActivities[id as keyof typeof homeActivities].name
  return activityLabels[id]
}

export interface SummaryItem {
  chapterId: ChapterId
  activityId: ActivityId
  label: string
  status: AdventureState['activities'][ActivityId]['status']
  completedAt: string | null
}

/** Actividades realizadas en orden real (casa según el orden elegido). */
export function activitySummary(s: AdventureState): SummaryItem[] {
  const items: SummaryItem[] = []
  for (const ch of chapters) {
    const ids =
      ch.id === 'home'
        ? [...s.home.order, ...HOME_ACTIVITY_IDS.filter((a) => !s.home.order.includes(a))]
        : (ch.activities as ActivityId[])
    for (const id of ids) {
      const act = s.activities[id]
      items.push({ chapterId: ch.id, activityId: id, label: activityDisplayName(s, id), status: act.status, completedAt: act.completedAt })
    }
  }
  return items
}

export function chapterTitleFor(s: AdventureState | null, chapterId: ChapterId): string {
  const ch = chapterById[chapterId]
  if (!s) return ch.mysteryTitle
  return s.chapters[chapterId].status === 'LOCKED' ? ch.mysteryTitle : ch.title
}

export function giftName(id: GiftId) {
  return giftConfig[id].name
}
