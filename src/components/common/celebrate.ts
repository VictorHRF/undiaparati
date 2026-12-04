import confetti from 'canvas-confetti'

const colors = ['#EBCBD2', '#B97D8A', '#D6B77C', '#B8C4AD', '#FFFBF7']

function reduced() {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
}

/** Confeti breve; no se ejecuta con prefers-reduced-motion. */
export function celebrate(kind: 'small' | 'big' | 'hearts' = 'small') {
  if (reduced()) return
  try {
    if (kind === 'small') {
      void confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 }, colors, disableForReducedMotion: true, scalar: 0.9 })
      return
    }
    if (kind === 'hearts') {
      const heart = confetti.shapeFromPath?.({ path: 'M0 3C-2-1-8-1-8 4c0 4 8 9 8 9s8-5 8-9c0-5-6-5-8-1z' })
      void confetti({ particleCount: 40, spread: 90, origin: { y: 0.6 }, colors: ['#B97D8A', '#EBCBD2'], shapes: heart ? [heart] : undefined, scalar: 1.6, disableForReducedMotion: true })
      return
    }
    const end = Date.now() + 1200
    const frame = () => {
      void confetti({ particleCount: 6, angle: 60, spread: 60, origin: { x: 0 }, colors, disableForReducedMotion: true })
      void confetti({ particleCount: 6, angle: 120, spread: 60, origin: { x: 1 }, colors, disableForReducedMotion: true })
      if (Date.now() < end) requestAnimationFrame(frame)
    }
    frame()
  } catch {
    /* la celebración nunca debe romper el flujo */
  }
}

/** Confeti cuando termina el giro de una tarjeta misteriosa (~1,2 s). */
export function celebrateAfterReveal(kind: 'small' | 'big' | 'hearts' = 'small') {
  if (reduced()) return
  setTimeout(() => celebrate(kind), 1200)
}
