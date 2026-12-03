import type { ReactNode } from 'react'
import { motion } from 'motion/react'
import { Illustration } from '../illustrations/Illustration'
import { Button } from './Button'
import { adventureConfig } from '../../config/adventure'

export function LoadingScreen({ label = 'Preparando tu aventura…' }: { label?: string }) {
  return (
    <div className="paper-bg flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center" role="status" aria-live="polite">
      <motion.div animate={{ rotate: [0, 8, -8, 0] }} transition={{ repeat: Infinity, duration: 2.4 }}>
        <Illustration name="bouquet" className="h-24 w-24" />
      </motion.div>
      <p className="font-serif text-2xl text-plum">{adventureConfig.appName}</p>
      <p className="text-plum-soft">{label}</p>
    </div>
  )
}

export function ErrorState({
  title = 'Algo no salió como esperábamos',
  message,
  detail,
  action,
  onRetry,
}: {
  title?: string
  message: string
  detail?: string
  action?: ReactNode
  onRetry?: () => void
}) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center gap-4 p-8 text-center" role="alert">
      <Illustration name="envelope" className="h-24 w-24" />
      <h2 className="text-2xl text-plum">{title}</h2>
      <p className="text-plum-soft">{message}</p>
      {detail && <p className="w-full overflow-auto rounded-xl bg-blush-soft p-3 text-left font-mono text-xs text-plum">{detail}</p>}
      {onRetry && <Button onClick={onRetry}>Intentar de nuevo</Button>}
      {action}
    </div>
  )
}

export function Notice({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'error' | 'success'; children: ReactNode }) {
  const tones = {
    info: 'bg-blush-soft text-plum border-blush',
    warn: 'bg-[#fbf0dc] text-[#7a5a22] border-gold/60',
    error: 'bg-[#f8e1de] text-[#7d2f2a] border-[#e7b3ad]',
    success: 'bg-sage/25 text-[#3f5233] border-sage',
  }
  return (
    <div role={tone === 'error' ? 'alert' : 'status'} className={`rounded-2xl border px-4 py-3 text-sm ${tones[tone]}`}>
      {children}
    </div>
  )
}

export function ProgressBar({ value, label }: { value: number; label?: string }) {
  const pct = Math.max(0, Math.min(100, value))
  return (
    <div className="w-full">
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-blush/60" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
        <motion.div className="h-full rounded-full bg-gradient-to-r from-rose to-gold" initial={false} animate={{ width: `${pct}%` }} transition={{ duration: 0.6 }} />
      </div>
    </div>
  )
}
