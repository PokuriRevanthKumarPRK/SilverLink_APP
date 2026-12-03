import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex min-h-14 items-center justify-center gap-3 rounded-xl px-6 py-3 text-xl font-bold transition-colors focus-visible:outline-offset-3 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:bg-[#183057]',
        secondary: 'border-2 border-primary bg-surface text-primary hover:bg-accent',
        quiet: 'text-primary underline-offset-4 hover:underline',
        danger: 'bg-danger text-white hover:bg-[#7d2222]',
      },
      size: {
        default: '',
        large: 'min-h-16 w-full px-8 text-2xl',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'default',
    },
  },
)

export function Button({ className, variant, size, type = 'button', ...props }) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />
}
