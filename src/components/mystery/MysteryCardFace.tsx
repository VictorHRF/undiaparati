import type { ReactNode, SVGProps } from 'react'
import { Diamond, Flower2, Heart, Moon, Sparkle, Sparkles, Star, Sun } from 'lucide-react'
import type { MysterySymbol, MysteryTone } from '../../config/mysteryCards'

/** Degradados por tono (clases completas para que Tailwind las detecte). */
const toneGradient: Record<MysteryTone, string> = {
  amber: 'from-[#f3c98b] via-[#e2a066] to-[#b9774f]',
  rose: 'from-[#efbcc7] via-rose to-rose-deep',
  sage: 'from-[#d3dcc8] via-sage to-sage-deep',
  lavender: 'from-[#ddd0ec] via-[#b5a3d1] to-[#7f6aa3]',
  plum: 'from-rose via-rose-deep to-plum',
  gold: 'from-[#f0dcae] via-gold to-gold-deep',
  sky: 'from-[#d3e4ee] via-[#9cbcd2] to-[#5f87a3]',
  peach: 'from-[#f8d5c2] via-[#eaa98c] to-[#c27a63]',
}

function Butterfly(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M12 7v13" />
      <path d="M12 9C10 5 4.5 3 3.5 5.5 2.6 7.8 5 11.5 12 12" />
      <path d="M12 9c2-4 7.5-6 8.5-3.5.9 2.3-1.5 6-8.5 6.5" />
      <path d="M12 12c-5 .5-7 3.5-5.8 5.5 1.2 1.9 4.3 1 5.8-2.5" />
      <path d="M12 12c5 .5 7 3.5 5.8 5.5-1.2 1.9-4.3 1-5.8-2.5" />
      <path d="M10.5 4.5 12 7l1.5-2.5" />
    </svg>
  )
}

const icons: Record<MysterySymbol, (p: SVGProps<SVGSVGElement>) => ReactNode> = {
  sun: (p) => <Sun {...p} />,
  heart: (p) => <Heart {...p} />,
  star: (p) => <Star {...p} />,
  moon: (p) => <Moon {...p} />,
  flower: (p) => <Flower2 {...p} />,
  butterfly: (p) => <Butterfly {...p} />,
  diamond: (p) => <Diamond {...p} />,
  sparkles: (p) => <Sparkles {...p} />,
}

export function MysterySymbolIcon({ symbol, className }: { symbol: MysterySymbol; className?: string }) {
  return icons[symbol]({ className, 'aria-hidden': true })
}

/**
 * Cara frontal de una tarjeta misteriosa: símbolo abstracto, color y, si se
 * indica, nombre y pista. Nunca muestra el resultado real.
 */
export function MysteryCardFace({
  symbol,
  tone,
  title,
  hint,
  size = 'md',
}: {
  symbol: MysterySymbol
  tone: MysteryTone
  title?: string | null
  hint?: string | null
  size?: 'sm' | 'md' | 'lg'
}) {
  const iconSize = size === 'lg' ? 'h-20 w-20' : size === 'md' ? 'h-11 w-11' : 'h-9 w-9'
  return (
    <div
      className={`relative flex h-full w-full flex-col items-center justify-center overflow-hidden rounded-[1.75rem] bg-gradient-to-br ${toneGradient[tone]} p-3 text-center text-paper shadow-lift`}
    >
      <div className="pointer-events-none absolute inset-1.5 rounded-[1.45rem] border border-dashed border-paper/60" />
      <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-paper/15" />
      <div className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-paper/10" />
      <Sparkle className="absolute left-3.5 top-3.5 h-3 w-3 animate-twinkle text-paper/90" aria-hidden />
      <Sparkle className="absolute bottom-3.5 right-3.5 h-3 w-3 animate-twinkle text-paper/90 [animation-delay:1.1s]" aria-hidden />
      <span className="flex items-center justify-center rounded-full bg-paper/20 p-2.5 ring-1 ring-paper/40 backdrop-blur-[1px]">
        <MysterySymbolIcon symbol={symbol} className={`${iconSize} drop-shadow-sm`} />
      </span>
      {title && (
        <p className={`mt-2.5 font-serif leading-tight text-balance [text-shadow:0_1px_6px_rgb(105_71_78/0.35)] ${size === 'lg' ? 'text-2xl' : size === 'md' ? 'text-base' : 'text-[13px]'}`}>
          {title}
        </p>
      )}
      {hint && (
        <p className={`mt-1 leading-snug text-paper/95 text-balance [text-shadow:0_1px_4px_rgb(105_71_78/0.35)] ${size === 'lg' ? 'text-base' : 'text-[11px]'}`}>{hint}</p>
      )}
    </div>
  )
}
