/**
 * MENSAJES ROMÁNTICOS Y TEXTOS NARRATIVOS
 * Cada arreglo de cadenas se muestra como párrafos.
 */
export const messages = {
  welcome: {
    greeting: '¡Feliz cumpleaños, Yani!',
    paragraphs: [
      'Hoy preparé algo diferente para ti.',
      'Un día lleno de aventuras, pequeñas sorpresas, regalos y momentos que quiero compartir contigo.',
      'Algunas cosas las decidirás tú, otras las dejaremos en manos del destino. Pero todas están preparadas con mucho amor.',
      'Hoy es un día para ti.',
    ],
    startButton: 'Comenzar nuestra aventura',
    continueButton: 'Continuar nuestra aventura',
    firstGiftTitle: 'Tu primer regalo',
    firstGiftText:
      'Las flores y la tarjeta que tienes en tus manos son el comienzo. Guárdalas bien: son el primer regalo de hoy.',
  },
  breakfast: {
    intro: 'La primera aventura de hoy comienza con algo delicioso, preparado especialmente para ti.',
    pickHint: 'Elige una de estas tarjetas para descubrir cómo empieza tu día.',
    button: 'Descubrir mi desayuno',
    finishButton: 'Hemos terminado el desayuno',
  },
  home: {
    intro:
      'Tres pequeñas aventuras te esperan aquí, en nuestro pequeño mundo. Las viviremos todas, pero cada tarjeta guarda un secreto: deja que ellas decidan el orden.',
    /** {round} y {total} se sustituyen por la ronda actual y el total. */
    roundLabel: 'Ronda {round} de {total}',
    pickHint: 'Elige una tarjeta para descubrir nuestra siguiente aventura.',
    rewardHint: 'Al terminarla, hay una recompensa esperándote.',
    finishButton: '¡Terminamos!',
    chapterDone: '¡Completaste las tres aventuras de casa! Es hora de salir a descubrir Cuernavaca.',
  },
  outdoor: {
    /** {count} se sustituye por el número de actividades disponibles. */
    intro: [
      '{count} posibles aventuras, un destino por descubrir.',
      'Hoy dejaremos que la suerte decida qué nos espera.',
      'Y como eres la cumpleañera, tienes {wildcards} por si el destino no te convence.',
    ],
    acceptButton: '¡Acepto este plan!',
    finishButton: 'Terminamos la aventura',
    noOptions:
      'El destino se está tomando una pequeña pausa. Espera un momento: tu guía de hoy está acomodando las cartas.',
    disabledSelected:
      'Hubo un pequeño cambio de planes con esta aventura. Tu guía de hoy lo resolverá en un momento, sin gastar tus comodines.',
  },
  lunch: {
    intro: ['Después de tantas aventuras, es momento de recuperar energías.', 'Hoy tú decides qué se nos antoja comer.'],
    pickHint: 'Cada tarjeta esconde un antojo distinto. Guíate por su pista y elige una.',
    changeHint: 'Elige otra tarjeta. Tu comodín solo se usará si confirmas el cambio.',
    confirmButton: '¡Esto se me antoja!',
    finishButton: 'Terminamos de comer',
    disabledSelected: 'Esa opción ya no está disponible. Puedes elegir otra sin gastar tu comodín.',
  },
  dessert: {
    intro: 'Siempre hay espacio para algo dulce, especialmente cuando estamos celebrando a alguien tan especial.',
    pickHint: 'Elige una tarjeta. Detrás de ella se esconde un pequeño antojo.',
    button: 'Descubrir mi postre',
    finishButton: 'Terminamos el postre',
  },
  final: {
    intro: [
      'Hoy jugamos, reímos, comimos, vivimos pequeñas aventuras y creamos nuevos recuerdos.',
      'Pero, de todas las cosas que hicimos, mi favorita fue poder compartir este día contigo.',
      'Antes de terminar nuestra aventura, todavía quiero entregarte algo que hice con mis propias manos, pensando especialmente en ti.',
    ],
    button: 'Descubrir mi última sorpresa',
    giftWaiting: 'Hay algo esperándote, hecho a mano y pensado solo para ti. Pídeme que te lo entregue.',
    finishButton: 'Cerrar nuestra aventura',
    closing: [
      'Espero que hayas disfrutado cada pequeño momento de este día tanto como yo disfruté prepararlo para ti.',
      'Gracias por compartir conmigo tus risas, tus aventuras y otro año de tu vida.',
      'Feliz cumpleaños, mi amor.',
      'Este fue un día para ti.',
    ],
  },
  album: {
    title: 'Los recuerdos de nuestro día',
    empty: 'Aquí vivirán las fotos de hoy. Cuando quieras, guarda el primer recuerdo.',
  },
  photosPrompt: {
    title: '¿Guardamos este momento?',
    text: 'Toma una foto o elige algunas de tu galería. También puedes hacerlo después.',
    skip: 'Ahora no',
  },
} as const

export function fillTemplate(text: string, values: Record<string, string | number>): string {
  return text.replace(/\{(\w+)\}/g, (_, key: string) => String(values[key] ?? `{${key}}`))
}
