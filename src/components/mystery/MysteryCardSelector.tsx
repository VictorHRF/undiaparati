import { useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import type { MysteryCardDesign } from '../../config/mysteryCards'
import { MysteryCardFace } from './MysteryCardFace'

/**
 * Tipos de selección que usan este componente. Solo documentan la intención:
 * las reglas (qué revela cada tarjeta, comodines, sorteo) viven en el capítulo
 * y en el servidor; aquí solo hay presentación.
 *  - FIXED_OUTCOME: varias tarjetas, mismo resultado (desayuno, postre).
 *  - RANDOM_PENDING: el servidor sortea una actividad pendiente (casa).
 *  - HINT_BASED: cada tarjeta es una opción real con su pista (comida).
 *  - RANDOM_WITH_WILDCARDS: mazo con comodines (exterior; usa MysteryCardFace).
 */
export type MysterySelectionKind = 'FIXED_OUTCOME' | 'RANDOM_PENDING' | 'HINT_BASED' | 'RANDOM_WITH_WILDCARDS'

export interface MysteryCardSelectorProps {
  kind: MysterySelectionKind
  cards: MysteryCardDesign[]
  /**
   * true cuando Supabase ya aceptó la selección y el resultado existe en el
   * estado compartido. El reverso SOLO se muestra entonces.
   */
  revealed: boolean
  /** Tarjeta elegida según el estado persistido (null si se desconoce). */
  selectedIndex: number | null
  /** Resultado real que aparece en el reverso de la tarjeta elegida. */
  reveal: ReactNode
  /**
   * Se llama al elegir una tarjeta. Debe devolver true si el servidor aceptó.
   * Mientras la promesa está pendiente no se permite otra selección.
   */
  onSelect: (index: number) => Promise<boolean>
  /** Hay una operación en curso (de esta u otra pantalla). */
  pending?: boolean
  /** Bloqueo total (p. ej. otra actividad en curso). */
  locked?: boolean
  /** Tarjetas que no se pueden elegir (p. ej. la opción actual al cambiar). */
  disabledIndexes?: number[]
  /** Tarjetas que no se muestran (p. ej. opciones deshabilitadas por el admin). Los índices no cambian. */
  hiddenIndexes?: number[]
  /** Columnas de la cuadrícula; por defecto 3 si hay tres tarjetas. */
  columns?: 2 | 3
  ariaLabel?: string
  /** Texto bajo las tarjetas mientras se guarda la elección. */
  savingLabel?: string
  testIdPrefix?: string
}

/**
 * Tarjetas misteriosas reutilizables: aparición escalonada, flotación discreta,
 * pulsación, y al confirmarse la selección en el servidor la tarjeta elegida
 * crece y gira para mostrar el resultado mientras las demás se desvanecen.
 * Con prefers-reduced-motion (MotionConfig reducedMotion="user") el resultado
 * aparece sin giro ni desplazamientos.
 */
export function MysteryCardSelector({
  kind,
  cards,
  revealed,
  selectedIndex,
  reveal,
  onSelect,
  pending = false,
  locked = false,
  disabledIndexes = [],
  hiddenIndexes = [],
  columns,
  ariaLabel = 'Tarjetas misteriosas',
  savingLabel = 'Guardando tu elección…',
  testIdPrefix = 'mystery-card',
}: MysteryCardSelectorProps) {
  const [pressed, setPressed] = useState<number | null>(null)
  const shownIndex = revealed ? (selectedIndex ?? pressed ?? 0) : null

  // Anima solo cuando la revelación ocurre con la pantalla abierta (aquí o en
  // otro teléfono). Al recargar, el resultado ya revelado aparece directamente.
  const [seen, setSeen] = useState(shownIndex)
  const [animateReveal, setAnimateReveal] = useState(false)
  if (seen !== shownIndex) {
    setSeen(shownIndex)
    setAnimateReveal(shownIndex !== null)
    // Volver a elegir (p. ej. cambio con comodín) empieza sin tarjeta presionada.
    if (shownIndex === null) setPressed(null)
  }

  const busy = pending || pressed !== null
  const cols = columns ?? (cards.length - hiddenIndexes.length === 3 ? 3 : 2)

  async function handleSelect(index: number) {
    if (busy || locked || disabledIndexes.includes(index) || hiddenIndexes.includes(index)) return
    setPressed(index)
    let ok = false
    try {
      ok = await onSelect(index)
    } finally {
      // Si falló, se puede volver a elegir; si funcionó, el estado persistido manda.
      if (!ok) setPressed(null)
    }
  }

  if (shownIndex !== null) {
    const design = cards[shownIndex] ?? cards[0]
    return (
      <div className="flex flex-col gap-3" data-kind={kind}>
        <motion.div
          layoutId={`${testIdPrefix}-${shownIndex}`}
          className="mx-auto w-full max-w-sm"
          style={{ perspective: 1400 }}
          initial={animateReveal ? { scale: 0.92, opacity: 0.85 } : false}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.45, ease: [0.3, 0.1, 0.2, 1] }}
        >
          <motion.div
            key={shownIndex}
            className="preserve-3d grid [&>*]:col-start-1 [&>*]:row-start-1"
            initial={{ rotateY: animateReveal ? 0 : 180 }}
            animate={{ rotateY: 180 }}
            transition={{ delay: animateReveal ? 0.5 : 0, duration: animateReveal ? 0.75 : 0, ease: [0.4, 0.1, 0.2, 1] }}
            data-testid={`${testIdPrefix}-revealed`}
          >
            <div className="backface-hidden min-h-[22rem]" aria-hidden>
              <MysteryCardFace symbol={design.symbol} tone={design.tone} title={design.title} hint={design.hint} size="lg" />
            </div>
            <div className="backface-hidden" style={{ transform: 'rotateY(180deg)' }}>
              <motion.div
                className="h-full"
                initial={animateReveal ? { opacity: 0, y: 8 } : false}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: animateReveal ? 1.05 : 0, duration: 0.45 }}
              >
                {reveal}
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-2" data-kind={kind}>
      <ul className={`grid gap-3 ${cols === 3 ? 'grid-cols-3' : 'grid-cols-2'}`} aria-label={ariaLabel}>
        {cards.map((card, i) => {
          if (hiddenIndexes.includes(i)) return null
          const isPressed = pressed === i
          const dimmed = pressed !== null && !isPressed
          const unavailable = disabledIndexes.includes(i)
          return (
            <motion.li
              key={`${card.title}-${i}`}
              className="h-full"
              initial={{ opacity: 0, y: 24, rotate: i % 2 ? 3 : -3 }}
              animate={{ opacity: dimmed ? 0.4 : unavailable ? 0.55 : 1, y: 0, rotate: 0, scale: isPressed ? 1.04 : dimmed ? 0.95 : 1 }}
              transition={{ delay: pressed === null ? i * 0.09 : 0, type: 'spring', stiffness: 260, damping: 22 }}
            >
              <motion.button
                type="button"
                layoutId={`${testIdPrefix}-${i}`}
                onClick={() => void handleSelect(i)}
                disabled={busy || locked || unavailable}
                whileTap={{ scale: 0.95 }}
                aria-label={card.hint ? `${card.title}. ${card.hint}` : `Tarjeta misteriosa: ${card.title}`}
                aria-busy={isPressed}
                data-testid={`${testIdPrefix}-${i}`}
                className={`block h-full w-full rounded-[1.75rem] disabled:cursor-not-allowed ${isPressed ? 'animate-glow' : ''}`}
              >
                <div
                  className={`${cols === 3 ? 'aspect-[3/4.4]' : 'h-full min-h-52'} ${pressed === null && !locked ? 'animate-float' : ''}`}
                  style={{ animationDelay: `${i * 0.7}s` }}
                >
                  <MysteryCardFace symbol={card.symbol} tone={card.tone} title={card.title} hint={card.hint} size={cols === 3 ? 'sm' : 'md'} />
                </div>
              </motion.button>
            </motion.li>
          )
        })}
      </ul>
      <p className="min-h-5 text-center text-sm text-plum-soft" role="status" aria-live="polite">
        {busy ? savingLabel : ''}
      </p>
    </div>
  )
}
