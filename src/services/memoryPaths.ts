import { HOME_ACTIVITY_IDS, type ActivityId } from '../types/adventure'
import type { MemoryChapterId, MemoryFolder } from '../types/memory'

/** Debe coincidir con public.udpt_memory_folder() en SQL. */
export function memoryFolder(chapterId: MemoryChapterId, activityId: ActivityId | null): MemoryFolder {
  if (activityId && (HOME_ACTIVITY_IDS as readonly string[]).includes(activityId)) return activityId as MemoryFolder
  if (chapterId === 'home') return 'general'
  return chapterId
}

export function memoryPaths(adventureId: string, chapterId: MemoryChapterId, activityId: ActivityId | null, memoryId: string) {
  const folder = memoryFolder(chapterId, activityId)
  return {
    folder,
    storagePath: `${adventureId}/${folder}/${memoryId}.jpg`,
    thumbnailPath: `${adventureId}/${folder}/${memoryId}-thumb.jpg`,
  }
}
