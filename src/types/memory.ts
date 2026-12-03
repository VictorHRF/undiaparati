import type { ActivityId, ChapterId, ActionSource } from './adventure'

/** Capítulo al que pertenece una fotografía; `general` = sin capítulo concreto. */
export type MemoryChapterId = ChapterId | 'general'

/** Carpetas dentro de `birthday-memories/{adventureId}/`. */
export const MEMORY_FOLDERS = [
  'welcome',
  'breakfast',
  'ping-pong',
  'massage',
  'mario-kart',
  'outdoor',
  'lunch',
  'dessert',
  'final',
  'general',
] as const
export type MemoryFolder = (typeof MEMORY_FOLDERS)[number]

export interface Memory {
  id: string
  adventureId: string
  chapterId: MemoryChapterId
  activityId: ActivityId | null
  storagePath: string
  thumbnailPath: string | null
  originalFilename: string | null
  mimeType: string
  fileSize: number
  width: number | null
  height: number | null
  description: string | null
  uploadedFrom: ActionSource
  capturedAt: string | null
  createdAt: string
}

export type PendingUploadStatus = 'pending' | 'uploading' | 'error'

/** Fotografía procesada que espera subirse (persistida en IndexedDB). */
export interface PendingUpload {
  id: string
  adventureId: string
  memoryEpoch: number
  chapterId: MemoryChapterId
  activityId: ActivityId | null
  folder: MemoryFolder
  storagePath: string
  thumbnailPath: string
  blob: Blob
  thumbBlob: Blob
  originalFilename: string | null
  mimeType: string
  width: number
  height: number
  description: string | null
  uploadedFrom: ActionSource
  capturedAt: string | null
  createdAt: string
  /** Pasos ya completados para no repetirlos. */
  fileUploaded: boolean
  thumbUploaded: boolean
  status: PendingUploadStatus
  attempts: number
  lastError: string | null
}
