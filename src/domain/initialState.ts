import {
  ACTIVITY_IDS,
  type MysteryState,
  CHAPTER_IDS,
  GIFT_IDS,
  type ActivityProgress,
  type AdventureState,
  type ChapterProgress,
  type GiftProgress,
} from '../types/adventure'
import { adventureConfig } from '../config/adventure'

export function createInitialMystery(): MysteryState {
  return { breakfastCard: null, dessertCard: null, homeRounds: [] }
}

/**
 * Estado inicial de una aventura.
 * ⚠️ Debe coincidir con public.udpt_initial_state() en SQL (lo verifica la prueba de paridad).
 */
export function createInitialState(): AdventureState {
  const chapters = Object.fromEntries(
    CHAPTER_IDS.map((id): [string, ChapterProgress] => [
      id,
      { status: id === 'welcome' ? 'AVAILABLE' : 'LOCKED', completedAt: null },
    ]),
  ) as AdventureState['chapters']

  const activities = Object.fromEntries(
    ACTIVITY_IDS.map((id): [string, ActivityProgress] => [id, { status: 'LOCKED', startedAt: null, completedAt: null }]),
  ) as AdventureState['activities']

  const gifts = Object.fromEntries(
    GIFT_IDS.map((id): [string, GiftProgress] => [id, { status: 'LOCKED', unlockedAt: null, receivedAt: null }]),
  ) as AdventureState['gifts']

  return {
    schemaVersion: 1,
    started: false,
    startedAt: null,
    finished: false,
    finishedAt: null,
    currentChapterId: 'welcome',
    chapters,
    activities,
    currentActivityId: null,
    home: { order: [] },
    outdoor: {
      deck: [],
      revealed: [],
      selected: null,
      confirmed: false,
      wildcards: { granted: adventureConfig.initialWildcards.outdoor, used: 0 },
    },
    lunch: {
      selected: null,
      confirmed: false,
      history: [],
      wildcards: { granted: adventureConfig.initialWildcards.lunch, used: 0 },
    },
    gifts,
    receivedGiftOrder: [],
    disabledActivities: [],
    disabledFoodOptions: [],
    settings: { showHintsBeforeReveal: true, activityDetails: {} },
    memoryEpoch: 0,
    mystery: createInitialMystery(),
  }
}
