import type { ActivityId, GiftId } from '../types/adventure'
import type { IllustrationKey } from '../components/illustrations/keys'

export interface GiftConfig {
  id: GiftId
  name: string
  message: string
  /** Actividad que lo desbloquea (null = inicio de la aventura). */
  activityId: ActivityId | null
  conditionLabel: string
  illustration: IllustrationKey
  /** Fotografía opcional del regalo (se muestra solo después de recibirlo). */
  imageUrl: string | null
}

export const gifts: Record<GiftId, GiftConfig> = {
  flowers: {
    id: 'flowers',
    name: 'Ramo y tarjeta',
    message: 'El comienzo de todo: flores para la cumpleañera y una tarjeta con la llave de esta aventura.',
    activityId: null,
    conditionLabel: 'Comenzar la aventura',
    illustration: 'bouquet',
    imageUrl: null,
  },
  'board-game': {
    id: 'board-game',
    name: 'Juego de mesa',
    message: 'Para que sigamos teniendo tardes de juegos, competencia y muchas risas juntos.',
    activityId: 'ping-pong',
    conditionLabel: 'Completar ping pong',
    illustration: 'gift-board-game',
    imageUrl: null,
  },
  crocs: {
    id: 'crocs',
    name: 'Crocs',
    message: 'Porque después de tantos días de trabajo, tus pies también merecen que los consientan.',
    activityId: 'massage',
    conditionLabel: 'Completar masaje',
    illustration: 'gift-clogs',
    imageUrl: null,
  },
  'mario-keychain': {
    id: 'mario-keychain',
    name: 'Llavero de Mario Bros.',
    message: 'Un pequeño recuerdo de nuestras aventuras y de todas las carreras que todavía nos quedan por jugar.',
    activityId: 'mario-kart',
    conditionLabel: 'Completar Mario Kart',
    illustration: 'gift-keychain',
    imageUrl: null,
  },
  'final-gift': {
    id: 'final-gift',
    name: 'Carta y pintura',
    message: 'Algo hecho con mis propias manos, pensando en ti en cada palabra y en cada pincelada.',
    activityId: 'final',
    conditionLabel: 'Completar la entrega final',
    illustration: 'letter-painting',
    imageUrl: null,
  },
}

export const HOME_GIFT_BY_ACTIVITY = {
  'ping-pong': 'board-game',
  massage: 'crocs',
  'mario-kart': 'mario-keychain',
} as const satisfies Record<string, GiftId>
