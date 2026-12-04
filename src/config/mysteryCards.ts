import type { FoodOptionId } from '../types/adventure'

/**
 * DISEÑO DE LAS TARJETAS MISTERIOSAS
 * Solo presentación: nombres, símbolos y colores abstractos. Ninguna tarjeta
 * debe insinuar el resultado real (sin fotos, logotipos ni emojis de comida).
 *
 * - Desayuno y postre: tres tarjetas distintas que llevan al MISMO resultado.
 * - Casa: tres tarjetas por ronda; el servidor sortea la actividad, así que
 *   ningún símbolo queda asociado a una actividad concreta.
 * - Comida: cada tarjeta corresponde a una opción real y muestra su pista
 *   (nombre misterioso y pista: src/config/activities.ts → foodOptions).
 */

export const MYSTERY_SYMBOLS = ['sun', 'heart', 'star', 'moon', 'flower', 'butterfly', 'diamond', 'sparkles'] as const
export type MysterySymbol = (typeof MYSTERY_SYMBOLS)[number]

export const MYSTERY_TONES = ['amber', 'rose', 'sage', 'lavender', 'plum', 'gold', 'sky', 'peach'] as const
export type MysteryTone = (typeof MYSTERY_TONES)[number]

export interface MysteryCardDesign {
  /** Nombre abstracto visible antes de revelar. */
  title: string
  symbol: MysterySymbol
  tone: MysteryTone
  /** Pista breve (solo en tarjetas basadas en pistas). */
  hint?: string
}

export const breakfastCards: MysteryCardDesign[] = [
  { title: 'Un nuevo amanecer', symbol: 'sun', tone: 'amber' },
  { title: 'Un toque de amor', symbol: 'heart', tone: 'rose' },
  { title: 'Una dulce sorpresa', symbol: 'sparkles', tone: 'sage' },
]

export const dessertCards: MysteryCardDesign[] = [
  { title: 'Un capricho', symbol: 'sparkles', tone: 'lavender' },
  { title: 'Dulce felicidad', symbol: 'heart', tone: 'rose' },
  { title: 'Un último antojo', symbol: 'star', tone: 'gold' },
]

/** Un juego de tres tarjetas por ronda (1, 2 y 3) para transmitir novedad. */
export const homeRoundCards: MysteryCardDesign[][] = [
  [
    { title: 'Un secreto de luna', symbol: 'moon', tone: 'lavender' },
    { title: 'Una estrella fugaz', symbol: 'star', tone: 'gold' },
    { title: 'Un latido', symbol: 'heart', tone: 'rose' },
  ],
  [
    { title: 'Un rayo de sol', symbol: 'sun', tone: 'amber' },
    { title: 'Una flor escondida', symbol: 'flower', tone: 'peach' },
    { title: 'Un aleteo', symbol: 'butterfly', tone: 'sky' },
  ],
  [
    { title: 'Un brillo único', symbol: 'diamond', tone: 'sky' },
    { title: 'Un destello', symbol: 'sparkles', tone: 'sage' },
    { title: 'Un último deseo', symbol: 'moon', tone: 'plum' },
  ],
]

export const homeCardsForRound = (round: number): MysteryCardDesign[] =>
  homeRoundCards[Math.min(Math.max(round, 1), homeRoundCards.length) - 1]

/** Comida: el nombre misterioso y la pista viven en activities.ts (creativeName / hint); aquí solo la apariencia. */
export const foodCardLooks: Record<FoodOptionId, Pick<MysteryCardDesign, 'symbol' | 'tone'>> = {
  pizza: { symbol: 'sun', tone: 'amber' },
  sushi: { symbol: 'moon', tone: 'lavender' },
  kfc: { symbol: 'diamond', tone: 'gold' },
  'carls-jr': { symbol: 'star', tone: 'rose' },
  wings: { symbol: 'sparkles', tone: 'peach' },
}

/** Exterior: solo se armoniza el reverso de las cartas (la lógica no cambia). */
export const outdoorCardLooks: Pick<MysteryCardDesign, 'symbol' | 'tone'>[] = [
  { symbol: 'star', tone: 'plum' },
  { symbol: 'moon', tone: 'lavender' },
  { symbol: 'diamond', tone: 'sky' },
  { symbol: 'flower', tone: 'rose' },
  { symbol: 'sun', tone: 'amber' },
]
