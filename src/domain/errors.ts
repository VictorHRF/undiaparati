import type { ServerErrorCode } from '../types/adventure'

/** Mensajes amigables para la cumpleañera (el admin además ve el código técnico). */
export const friendlyErrors: Record<ServerErrorCode | 'OFFLINE' | 'NETWORK' | 'STALE' | 'UNKNOWN', string> = {
  INVALID_ACTION: 'Algo no salió como esperábamos. Inténtalo de nuevo.',
  INVALID_TRANSITION: 'Este paso ya no aplica; actualizamos la aventura.',
  ALREADY_DONE: 'Esto ya estaba listo.',
  NOT_STARTED: 'La aventura todavía no comienza.',
  CHAPTER_LOCKED: 'Este capítulo todavía está guardado bajo llave.',
  ACTIVITY_IN_PROGRESS: 'Primero terminemos la actividad en curso.',
  OPTION_DISABLED: 'Esta opción ya no está disponible.',
  NO_WILDCARDS: 'Ya no quedan comodines.',
  GIFT_LOCKED: 'Ese regalo todavía está guardado.',
  GIFT_NOT_RECEIVED: 'Primero recibe tu sorpresa.',
  INVALID_STATE: 'Los datos no tienen un formato válido.',
  VERSION_CONFLICT: 'La aventura cambió en otro teléfono. Revisa y confirma de nuevo.',
  STALE: 'La aventura cambió en otro teléfono. Revisa y confirma de nuevo.',
  NOT_FOUND: 'No encontramos la aventura configurada.',
  STALE_EPOCH: 'Esta foto pertenecía a una versión anterior del álbum.',
  FILE_MISSING: 'La foto no terminó de subirse. Lo intentaremos otra vez.',
  CONFIRMATION_REQUIRED: 'Falta la confirmación.',
  OFFLINE: 'Sin conexión. Necesitamos internet para guardar esta decisión.',
  NETWORK: 'No pudimos comunicarnos con el servidor. Inténtalo de nuevo en un momento.',
  UNKNOWN: 'Ocurrió un error inesperado. Inténtalo de nuevo.',
}

export function friendlyError(code: string | undefined | null): string {
  return (code && friendlyErrors[code as keyof typeof friendlyErrors]) || friendlyErrors.UNKNOWN
}
