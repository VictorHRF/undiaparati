import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react'
import { Loader2 } from 'lucide-react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold'

const styles: Record<Variant, string> = {
  primary: 'bg-rose text-paper shadow-[0_10px_24px_-12px_rgb(154_94_108/0.8)] hover:bg-rose-deep active:bg-rose-deep',
  secondary: 'bg-paper text-plum border border-blush hover:bg-blush-soft active:bg-blush-soft',
  ghost: 'bg-transparent text-plum hover:bg-blush-soft/70 active:bg-blush-soft',
  danger: 'bg-[#9b3d3d] text-paper hover:bg-[#843333]',
  gold: 'bg-gold text-plum shadow-[0_10px_24px_-12px_rgb(168_135_74/0.9)] hover:bg-[#cfac6b]',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  loading?: boolean
  icon?: ReactNode
  size?: 'md' | 'lg' | 'sm'
  block?: boolean
  ref?: Ref<HTMLButtonElement>
}

export function Button({ variant = 'primary', loading, icon, size = 'md', block, className = '', children, disabled, ...rest }: ButtonProps) {
  const sizes = { sm: 'min-h-10 px-3 text-sm rounded-xl', md: 'min-h-12 px-5 text-base rounded-2xl', lg: 'min-h-14 px-6 text-lg rounded-2xl' }
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex items-center justify-center gap-2 font-semibold transition-colors duration-150 select-none disabled:cursor-not-allowed disabled:opacity-55 ${sizes[size]} ${styles[variant]} ${block ? 'w-full' : ''} ${className}`}
    >
      {loading ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> : icon}
      {children}
    </button>
  )
}
