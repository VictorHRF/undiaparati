import { useEffect, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'

type Toast = { id: number; message: string; tone: 'info' | 'success' | 'error' }
const listeners = new Set<(t: Toast) => void>()
let seq = 0

export function toast(message: string, tone: Toast['tone'] = 'info') {
  const t = { id: ++seq, message, tone }
  for (const l of listeners) l(t)
}

export function Toaster() {
  const [items, setItems] = useState<Toast[]>([])
  useEffect(() => {
    const add = (t: Toast) => {
      setItems((xs) => [...xs.slice(-2), t])
      setTimeout(() => setItems((xs) => xs.filter((x) => x.id !== t.id)), t.tone === 'error' ? 6000 : 3200)
    }
    listeners.add(add)
    return () => {
      listeners.delete(add)
    }
  }, [])
  const tones = { info: 'bg-plum text-paper', success: 'bg-sage-deep text-paper', error: 'bg-[#8a3a33] text-paper' }
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex flex-col items-center gap-2 p-3 pt-safe" aria-live="polite">
      <AnimatePresence>
        {items.map((t) => (
          <motion.div
            key={t.id}
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            className={`pointer-events-auto max-w-sm rounded-2xl px-4 py-2.5 text-sm font-medium shadow-lg ${tones[t.tone]}`}
          >
            {t.message}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
