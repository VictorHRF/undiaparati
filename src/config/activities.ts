import type {
  ActivityId,
  ChapterId,
  FixedActivityId,
  FoodOptionId,
  GiftId,
  HomeActivityId,
  OutdoorOptionId,
} from '../types/adventure'
import type { IllustrationKey } from '../components/illustrations/keys'

/**
 * ACTIVIDADES, OPCIONES Y DETALLES
 * - `imageUrl`: fotografía opcional (en /public o URL de Supabase Storage). Si es null se usa la ilustración.
 * - Los datos de establecimientos (venue, address, mapsUrl) también se pueden editar el día del evento desde /admin.
 *   No se inventaron ubicaciones, horarios ni precios: complétalos tú.
 */

export interface FixedActivityConfig {
  id: FixedActivityId
  chapterId: ChapterId
  revealTitle: string
  revealText: string
  illustration: IllustrationKey
  imageUrl: string | null
}

export const fixedActivities: Record<FixedActivityId, FixedActivityConfig> = {
  breakfast: {
    id: 'breakfast',
    chapterId: 'breakfast',
    revealTitle: '¡Chilaquiles hechos por mí!',
    revealText: 'Hoy tienes un chef privado. No prometo una estrella Michelin, pero sí mucho amor en cada bocado.',
    illustration: 'chilaquiles',
    imageUrl: null,
  },
  dessert: {
    id: 'dessert',
    chapterId: 'dessert',
    revealTitle: '¡Vamos por un helado!',
    revealText: 'Una pequeña pausa para disfrutar algo dulce juntos en Pastelería La Esperanza.',
    illustration: 'ice-cream',
    imageUrl: null,
  },
  final: {
    id: 'final',
    chapterId: 'final',
    revealTitle: 'Algo hecho con mis manos',
    revealText: 'Una carta escrita por mí y una pintura hecha especialmente para ti.',
    illustration: 'letter-painting',
    imageUrl: null,
  },
}

export interface HomeActivityConfig {
  id: HomeActivityId
  mysteryName: string
  hint: string
  name: string
  revealText: string
  durationMinutes: number
  giftId: GiftId
  illustration: IllustrationKey
  imageUrl: string | null
}

export const homeActivities: Record<HomeActivityId, HomeActivityConfig> = {
  'ping-pong': {
    id: 'ping-pong',
    mysteryName: 'Una pequeña competencia',
    hint: 'Reflejos, velocidad y un poco de rivalidad.',
    name: 'Partida de ping pong',
    revealText: 'Vamos a descubrir quién domina la mesa. Aunque hoy quizá tenga que dejarte ganar.',
    durationMinutes: 45,
    giftId: 'board-game',
    illustration: 'ping-pong',
    imageUrl: null,
  },
  massage: {
    id: 'massage',
    mysteryName: 'Un momento para ti',
    hint: 'Relájate y deja que yo me encargue del resto.',
    name: 'Masaje relajante preparado por mí',
    revealText: 'Es momento de olvidarte de todo, relajarte y dejar que te consienta un poquito.',
    durationMinutes: 30,
    giftId: 'crocs',
    illustration: 'massage',
    imageUrl: null,
  },
  'mario-kart': {
    id: 'mario-kart',
    mysteryName: 'Una batalla legendaria',
    hint: 'Caparazones, velocidad y muchas risas.',
    name: 'Batalla de Mario Kart',
    revealText: 'Prepárate para una batalla de velocidad. Que gane el mejor, aunque seas la cumpleañera.',
    durationMinutes: 30,
    giftId: 'mario-keychain',
    illustration: 'race',
    imageUrl: null,
  },
}

export interface OptionConfig<Id extends string> {
  id: Id
  name: string
  /** Nombre misterioso (comida, visible antes de revelar) o título creativo (exterior). */
  creativeName: string
  hint: string
  description: string
  durationMinutes: number | null
  illustration: IllustrationKey
  imageUrl: string | null
  venue: string | null
  address: string | null
  mapsUrl: string | null
  notes: string | null
}

export const outdoorOptions: Record<OutdoorOptionId, OptionConfig<OutdoorOptionId>> = {
  bowling: {
    id: 'bowling',
    name: 'Boliche',
    creativeName: 'Chuza para la cumpleañera',
    hint: 'Una aventura donde la puntería será tu mejor aliada.',
    description: 'Unas líneas de boliche, zapatos chistosos y la oportunidad de presumir tu mejor tiro.',
    durationMinutes: null,
    illustration: 'bowling',
    imageUrl: null,
    venue: null,
    address: null,
    mapsUrl: null,
    notes: null,
  },
  'go-karts': {
    id: 'go-karts',
    name: 'Go karts',
    creativeName: 'Pista de campeones',
    hint: 'Un poco de adrenalina y mucha velocidad.',
    description: 'Casco puesto, motor encendido: una carrera de verdad para ver quién llega primero a la meta.',
    durationMinutes: null,
    illustration: 'go-kart',
    imageUrl: null,
    venue: null,
    address: null,
    mapsUrl: null,
    notes: null,
  },
  'park-bike': {
    id: 'park-bike',
    name: 'Parque y paseo en bicicletas',
    creativeName: 'Rodando juntos',
    hint: 'Aire fresco, naturaleza y movimiento.',
    description: 'Un paseo en bicicleta por el parque, sin prisa, disfrutando el sol de Cuernavaca.',
    durationMinutes: null,
    illustration: 'bike',
    imageUrl: null,
    venue: null,
    address: null,
    mapsUrl: null,
    notes: null,
  },
  'mini-golf': {
    id: 'mini-golf',
    name: '100% Natural y minigolf',
    creativeName: 'Hoyo en uno',
    hint: 'Una pequeña competencia donde la precisión importa.',
    description: 'Algo rico en 100% Natural y después una partida de minigolf para medir nuestra puntería.',
    durationMinutes: null,
    illustration: 'mini-golf',
    imageUrl: null,
    venue: null,
    address: null,
    mapsUrl: null,
    notes: null,
  },
  'board-games': {
    id: 'board-games',
    name: 'Yellow Rabbit y juegos de mesa',
    creativeName: 'La madriguera de los juegos',
    hint: 'Un lugar para pensar, jugar y reír juntos.',
    description: 'Una tarde en Yellow Rabbit entre juegos de mesa, estrategia y muchas risas.',
    durationMinutes: null,
    illustration: 'board-games',
    imageUrl: null,
    venue: 'Yellow Rabbit',
    address: null,
    mapsUrl: null,
    notes: null,
  },
}

export const foodOptions: Record<FoodOptionId, OptionConfig<FoodOptionId>> = {
  pizza: {
    id: 'pizza',
    name: 'Pizza',
    creativeName: 'Un clásico irresistible',
    hint: 'Algo caliente que podemos compartir.',
    description: 'Pizza para compartir, con todo el queso que se te antoje.',
    durationMinutes: null,
    illustration: 'pizza',
    imageUrl: null,
    venue: null,
    address: null,
    mapsUrl: null,
    notes: null,
  },
  sushi: {
    id: 'sushi',
    name: 'Sushi',
    creativeName: 'Un viaje inesperado',
    hint: 'Una combinación de sabores de tierras lejanas.',
    description: 'Rollos, palillos y un pequeño viaje a Japón sin salir de Cuernavaca.',
    durationMinutes: null,
    illustration: 'sushi',
    imageUrl: null,
    venue: null,
    address: null,
    mapsUrl: null,
    notes: null,
  },
  kfc: {
    id: 'kfc',
    name: 'KFC',
    creativeName: 'Una sorpresa crujiente',
    hint: 'El secreto está en su textura.',
    description: 'Pollo crujiente para recuperar energías después de tanta aventura.',
    durationMinutes: null,
    illustration: 'fried-chicken',
    imageUrl: null,
    venue: 'KFC',
    address: null,
    mapsUrl: null,
    notes: null,
  },
  'carls-jr': {
    id: 'carls-jr',
    name: "Carl's Jr.",
    creativeName: 'Un gran antojo',
    hint: 'Varias capas de felicidad.',
    description: 'Una hamburguesa grande, papas y un antojo bien merecido.',
    durationMinutes: null,
    illustration: 'burger',
    imageUrl: null,
    venue: "Carl's Jr.",
    address: null,
    mapsUrl: null,
    notes: null,
  },
  wings: {
    id: 'wings',
    name: 'Alitas',
    creativeName: 'Una explosión de sabor',
    hint: 'Tú decides qué tan atrevido será el sabor.',
    description: 'Alitas con tus salsas favoritas, para chuparse los dedos.',
    durationMinutes: null,
    illustration: 'wings',
    imageUrl: null,
    venue: null,
    address: null,
    mapsUrl: null,
    notes: null,
  },
}

/** Etiqueta legible de cada ranura de actividad (para resúmenes e historial). */
export const activityLabels: Record<ActivityId, string> = {
  breakfast: 'Desayuno: chilaquiles',
  'ping-pong': 'Ping pong',
  massage: 'Masaje',
  'mario-kart': 'Mario Kart',
  outdoor: 'Aventura exterior',
  lunch: 'Comida',
  dessert: 'Helado en Pastelería La Esperanza',
  final: 'Carta y pintura',
}
