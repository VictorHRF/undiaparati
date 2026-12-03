import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { motion } from 'motion/react'
import { ArrowLeft, Sparkles } from 'lucide-react'
import { chapterById } from '../../config/chapters'
import type { ChapterId } from '../../types/adventure'
import type { MemoryChapterId } from '../../types/memory'
import type { ActivityId } from '../../types/adventure'
import { messages } from '../../config/messages'
import { MemoryCapture } from '../memories/MemoryCapture'
import { Button } from '../common/Button'
import { Illustration } from '../illustrations/Illustration'

export function ChapterShell({ chapterId, children, quiet }: { chapterId: ChapterId; children: ReactNode; quiet?: boolean }) {
  const ch = chapterById[chapterId]
  return (
    <motion.article
      className="flex flex-col gap-5"
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      aria-labelledby={`chapter-${chapterId}-title`}
    >
      <div className="flex items-center gap-3">
        <Link to="/cumpleanera" className="rounded-full p-2 text-plum hover:bg-blush-soft" aria-label="Volver al mapa">
          <ArrowLeft className="h-5 w-5" aria-hidden />
        </Link>
        <div>
          {!quiet && <p className="text-xs font-semibold uppercase tracking-[0.2em] text-rose">Capítulo {ch.number}</p>}
          <h1 id={`chapter-${chapterId}-title`} className="text-2xl leading-tight text-plum text-balance sm:text-3xl">
            {ch.title}
          </h1>
        </div>
      </div>
      {children}
    </motion.article>
  )
}

export function Paragraphs({ lines, className = '' }: { lines: readonly string[]; className?: string }) {
  return (
    <div className={`space-y-3 ${className}`}>
      {lines.map((l) => (
        <p key={l}>{l}</p>
      ))}
    </div>
  )
}

export function PhotoPrompt({
  chapterId,
  activityId,
  onFinish,
  title = messages.photosPrompt.title,
}: {
  chapterId: MemoryChapterId
  activityId: ActivityId | null
  onFinish: () => void
  title?: string
}) {
  return (
    <motion.section
      className="card flex flex-col gap-4 p-5"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      aria-label="Guardar fotos"
    >
      <div className="flex items-center gap-3">
        <Illustration name="sparkles" className="h-14 w-14 shrink-0" />
        <div>
          <h2 className="text-xl text-plum">{title}</h2>
          <p className="text-sm text-plum-soft">{messages.photosPrompt.text}</p>
        </div>
      </div>
      <MemoryCapture chapterId={chapterId} activityId={activityId} compact />
      <Button variant="ghost" onClick={onFinish} block>
        {messages.photosPrompt.skip} · Continuar
      </Button>
    </motion.section>
  )
}

/** Tarjeta que gira para revelar su contenido. */
export function FlipCard({
  flipped,
  front,
  back,
  className = '',
  minHeight = 'min-h-72',
}: {
  flipped: boolean
  front: ReactNode
  back: ReactNode
  className?: string
  minHeight?: string
}) {
  return (
    <div className={`relative ${minHeight} ${className}`} style={{ perspective: 1200 }}>
      <motion.div
        className={`preserve-3d relative h-full w-full ${minHeight}`}
        initial={false}
        animate={{ rotateY: flipped ? 180 : 0 }}
        transition={{ duration: 0.7, ease: [0.4, 0.1, 0.2, 1] }}
      >
        <div className="backface-hidden absolute inset-0" aria-hidden={flipped}>
          {front}
        </div>
        <div className="backface-hidden absolute inset-0" style={{ transform: 'rotateY(180deg)' }} aria-hidden={!flipped}>
          {back}
        </div>
      </motion.div>
    </div>
  )
}

export function MysteryFace({ label, hint, small }: { label?: string; hint?: string | null; small?: boolean }) {
  return (
    <div className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-rose via-rose-deep to-plum p-4 text-center text-paper shadow-lift">
      <div className="absolute inset-2 rounded-[1.4rem] border border-dashed border-gold/70" />
      <Sparkles className="absolute left-4 top-4 h-4 w-4 text-gold" aria-hidden />
      <Sparkles className="absolute bottom-4 right-4 h-4 w-4 text-gold" aria-hidden />
      <span className={`font-serif ${small ? 'text-5xl' : 'text-7xl'} leading-none text-paper/95`} aria-hidden>
        ?
      </span>
      {label && <p className={`mt-2 font-serif ${small ? 'text-sm' : 'text-lg'} text-balance`}>{label}</p>}
      {hint && <p className={`mt-1 ${small ? 'text-[11px] leading-tight' : 'text-sm'} text-paper/85 text-balance`}>{hint}</p>}
    </div>
  )
}

export function WildcardCounter({ available, total, label = 'Comodines' }: { available: number; total: number; label?: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full bg-paper px-3 py-1.5 shadow-card" role="status" aria-label={`${label}: ${available} de ${total}`}>
      <span className="text-xs font-semibold uppercase tracking-wider text-plum-soft">{label}</span>
      <span className="flex gap-1" aria-hidden>
        {Array.from({ length: Math.max(total, available) }).map((_, i) => (
          <motion.span
            key={i}
            initial={false}
            animate={{ scale: i < available ? 1 : 0.8, opacity: i < available ? 1 : 0.35 }}
            className={`flex h-5 w-5 items-center justify-center rounded-full text-[11px] ${i < available ? 'bg-gold text-plum' : 'bg-blush text-plum-soft'}`}
          >
            ★
          </motion.span>
        ))}
      </span>
    </div>
  )
}

export function DetailsBlock({ venue, address, mapsUrl, duration }: { venue: string | null; address: string | null; mapsUrl: string | null; duration: number | null }) {
  if (!venue && !address && !mapsUrl && !duration) return null
  return (
    <dl className="grid gap-1 rounded-2xl bg-cream p-3 text-sm text-plum">
      {venue && (
        <div className="flex gap-2">
          <dt className="font-semibold">Lugar:</dt>
          <dd>{venue}</dd>
        </div>
      )}
      {address && (
        <div className="flex gap-2">
          <dt className="font-semibold">Dirección:</dt>
          <dd>{address}</dd>
        </div>
      )}
      {duration && (
        <div className="flex gap-2">
          <dt className="font-semibold">Duración:</dt>
          <dd>~{duration} min</dd>
        </div>
      )}
      {mapsUrl && (
        <a href={mapsUrl} target="_blank" rel="noopener noreferrer" className="mt-1 font-semibold text-rose-deep underline underline-offset-2">
          Abrir en el mapa
        </a>
      )}
    </dl>
  )
}

export function ErrorLine({ message }: { message: string | null }) {
  if (!message) return null
  return (
    <p role="alert" className="rounded-xl bg-[#f8e1de] px-3 py-2 text-center text-sm text-[#7d2f2a]">
      {message}
    </p>
  )
}
