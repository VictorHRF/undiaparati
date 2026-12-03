/**
 * PERSONALIZACIÓN GENERAL
 * Cambia aquí nombres, fecha y textos de portada sin tocar reglas de negocio.
 */
export const adventureConfig = {
  appName: 'Un día para ti',
  subtitle: 'Una aventura de cumpleaños para Yani.',
  recipient: 'Yani',
  /** Fecha del evento (ISO) y cómo se muestra en la portada. */
  eventDate: '2026-12-05',
  eventDateLabel: '05 · 12 · 2026',
  eventDateLong: 'sábado 5 de diciembre de 2026',
  location: 'Cuernavaca, Morelos',
  /** Cómo te nombra la app en los mensajes de espera («espera a que … lo resuelva»). */
  organizerName: 'tu chef y guía de hoy',
  /**
   * Fotografía personal opcional de la portada.
   * ⚠️ Todo lo que pongas en /public es PÚBLICO para quien tenga la URL.
   * Ejemplo: '/images/personal/portada.jpg'. `null` muestra la ilustración.
   */
  welcomePhotoUrl: null as string | null,
  /** Comodines iniciales (deben coincidir con udpt_initial_state() en SQL). */
  initialWildcards: { outdoor: 2, lunch: 1 },
} as const
