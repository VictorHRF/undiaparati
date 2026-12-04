import { z } from 'zod'
import {
  MYSTERY_CARD_COUNT,
  ACTIVITY_IDS,
  CHAPTER_IDS,
  FOOD_OPTION_IDS,
  GIFT_IDS,
  HOME_ACTIVITY_IDS,
  OUTDOOR_OPTION_IDS,
  type AdventureState,
} from '../types/adventure'

const ts = z.string().nullable()
const chapterId = z.enum(CHAPTER_IDS)
const activityId = z.enum(ACTIVITY_IDS)
const outdoorId = z.enum(OUTDOOR_OPTION_IDS)
const foodId = z.enum(FOOD_OPTION_IDS)
const giftId = z.enum(GIFT_IDS)
const wildcards = z.object({ granted: z.number().int().min(0).max(99), used: z.number().int().min(0).max(99) })

function record<K extends readonly [string, ...string[]], V extends z.ZodType>(keys: K, value: V) {
  return z.object(Object.fromEntries(keys.map((k) => [k, value])) as { [P in K[number]]: V })
}

const cardIndex = z.number().int().min(0).max(MYSTERY_CARD_COUNT - 1)

const mystery = z.object({
  breakfastCard: cardIndex.nullable(),
  dessertCard: cardIndex.nullable(),
  homeRounds: z
    .array(
      z.object({
        round: z.number().int().min(1).max(10),
        cardIndex,
        activityId: z.enum(HOME_ACTIVITY_IDS),
        revealedAt: ts,
      }),
    )
    .max(20),
})

const details = z.object({
  venue: z.string().max(300).optional(),
  address: z.string().max(300).optional(),
  mapsUrl: z.string().max(500).optional(),
  notes: z.string().max(1000).optional(),
})

export const adventureStateSchema = z
  .object({
    schemaVersion: z.literal(1),
    started: z.boolean(),
    startedAt: ts,
    finished: z.boolean(),
    finishedAt: ts,
    currentChapterId: chapterId,
    chapters: record(
      CHAPTER_IDS,
      z.object({ status: z.enum(['LOCKED', 'AVAILABLE', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED']), completedAt: ts }),
    ),
    activities: record(
      ACTIVITY_IDS,
      z.object({
        status: z.enum(['LOCKED', 'AVAILABLE', 'REVEALED', 'CONFIRMED', 'IN_PROGRESS', 'COMPLETED', 'SKIPPED']),
        startedAt: ts,
        completedAt: ts,
      }),
    ),
    currentActivityId: activityId.nullable(),
    home: z.object({ order: z.array(z.enum(HOME_ACTIVITY_IDS)).max(3) }),
    outdoor: z.object({
      deck: z.array(outdoorId).max(5),
      revealed: z.array(outdoorId).max(5),
      selected: outdoorId.nullable(),
      confirmed: z.boolean(),
      wildcards,
    }),
    lunch: z.object({
      selected: foodId.nullable(),
      confirmed: z.boolean(),
      history: z.array(foodId).max(50),
      wildcards,
    }),
    gifts: record(
      GIFT_IDS,
      z.object({ status: z.enum(['LOCKED', 'UNLOCKED', 'RECEIVED']), unlockedAt: ts, receivedAt: ts }),
    ),
    receivedGiftOrder: z.array(giftId).max(5),
    disabledActivities: z.array(outdoorId).max(5),
    disabledFoodOptions: z.array(foodId).max(5),
    settings: z.object({
      showHintsBeforeReveal: z.boolean(),
      activityDetails: z.partialRecord(z.enum([...OUTDOOR_OPTION_IDS, ...FOOD_OPTION_IDS]), details),
    }),
    memoryEpoch: z.number().int().min(0),
    /** Opcional: los estados anteriores a las tarjetas misteriosas no lo tienen. */
    mystery: mystery.optional(),
  })
  .superRefine((s, ctx) => {
    if (s.outdoor.wildcards.used > s.outdoor.wildcards.granted || s.lunch.wildcards.used > s.lunch.wildcards.granted) {
      ctx.addIssue({ code: 'custom', message: 'Comodines usados mayores a los otorgados' })
    }
    if (new Set(s.receivedGiftOrder).size !== s.receivedGiftOrder.length) {
      ctx.addIssue({ code: 'custom', message: 'Regalos duplicados en el orden de entrega' })
    }
    const inProgress = Object.entries(s.activities).filter(([, a]) => a.status === 'IN_PROGRESS')
    if (inProgress.length > 1) ctx.addIssue({ code: 'custom', message: 'Más de una actividad en curso' })
  })

export type ParsedState = z.infer<typeof adventureStateSchema>

export function parseAdventureState(value: unknown): AdventureState | null {
  const result = adventureStateSchema.safeParse(value)
  return result.success ? (result.data as AdventureState) : null
}

export function describeStateErrors(value: unknown): string[] {
  const result = adventureStateSchema.safeParse(value)
  if (result.success) return []
  return result.error.issues.slice(0, 8).map((i) => `${i.path.join('.') || '(raíz)'}: ${i.message}`)
}
