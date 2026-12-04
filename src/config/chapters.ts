import type { ActivityId, ChapterId, ChapterType } from '../types/adventure'
import type { IllustrationKey } from '../components/illustrations/keys'

export interface ChapterConfig {
  id: ChapterId
  number: number
  title: string
  /** Nombre que se muestra mientras el capítulo está bloqueado (sin spoilers). */
  mysteryTitle: string
  /** Descripción breve cuando está disponible (sin spoilers). */
  teaser: string
  type: ChapterType
  /** Horario de referencia para el organizador (no desbloquea nada). */
  time: string
  activities: ActivityId[]
  illustration: IllustrationKey
}

export const chapters: ChapterConfig[] = [
  {
    id: 'welcome',
    number: 1,
    title: 'El inicio de nuestra aventura',
    mysteryTitle: 'El inicio',
    teaser: 'Flores, una tarjeta y el comienzo de todo.',
    type: 'WELCOME',
    time: '08:30',
    activities: [],
    illustration: 'bouquet',
  },
  {
    id: 'breakfast',
    number: 2,
    title: 'Una mañana hecha con amor',
    mysteryTitle: 'Una mañana especial',
    teaser: 'La primera aventura empieza con algo rico.',
    type: 'FIXED',
    time: '09:00',
    activities: ['breakfast'],
    illustration: 'sunrise',
  },
  {
    id: 'home',
    number: 3,
    title: 'Nuestro pequeño mundo',
    mysteryTitle: 'Tres pequeñas aventuras',
    teaser: 'Tres rondas de tarjetas. Cada aventura esconde un regalo.',
    type: 'FREE_ORDER',
    time: '10:15',
    activities: ['ping-pong', 'massage', 'mario-kart'],
    illustration: 'house',
  },
  {
    id: 'outdoor',
    number: 4,
    title: 'Dejémoslo al destino',
    mysteryTitle: 'Un destino por descubrir',
    teaser: 'Cartas misteriosas y un poco de suerte.',
    type: 'RANDOM',
    time: '12:00',
    activities: ['outdoor'],
    illustration: 'cards',
  },
  {
    id: 'lunch',
    number: 5,
    title: 'El antojo del día',
    mysteryTitle: 'Un antojo',
    teaser: 'Tú decides qué se nos antoja.',
    type: 'CHOICE',
    time: '15:00',
    activities: ['lunch'],
    illustration: 'plate',
  },
  {
    id: 'dessert',
    number: 6,
    title: 'Un dulce momento',
    mysteryTitle: 'Algo dulce',
    teaser: 'Siempre hay espacio para algo más.',
    type: 'FIXED',
    time: '16:30',
    activities: ['dessert'],
    illustration: 'sparkles',
  },
  {
    id: 'final',
    number: 7,
    title: 'El final de un día especial',
    mysteryTitle: 'La última sorpresa',
    teaser: 'Lo más especial, al final.',
    type: 'FINAL',
    time: '17:30',
    activities: ['final'],
    illustration: 'envelope',
  },
]

export const chapterById = Object.fromEntries(chapters.map((c) => [c.id, c])) as Record<ChapterId, ChapterConfig>

/** Itinerario completo para el organizador (incluye momentos sin capítulo propio). */
export const itinerary: { time: string; label: string; chapterId: ChapterId | null }[] = [
  { time: '08:30', label: 'Recoger a Yani, entregar flores y tarjeta con QR', chapterId: 'welcome' },
  { time: '09:00', label: 'Desayuno: chilaquiles hechos por mí', chapterId: 'breakfast' },
  { time: '10:15', label: 'Primera actividad en casa', chapterId: 'home' },
  { time: '11:00', label: 'Segunda actividad en casa', chapterId: 'home' },
  { time: '11:30', label: 'Tercera actividad en casa', chapterId: 'home' },
  { time: '12:00', label: 'Salida a Cuernavaca y actividad exterior', chapterId: 'outdoor' },
  { time: '15:00', label: 'Comida', chapterId: 'lunch' },
  { time: '16:30', label: 'Postre: helado en Pastelería La Esperanza', chapterId: 'dessert' },
  { time: '17:30', label: 'Regreso a casa de Yani y celebración familiar', chapterId: 'final' },
]
