import { cva, type VariantProps } from 'class-variance-authority'
import { Slot } from 'radix-ui'
import type { ComponentProps } from 'react'

import { LoadingSpinner } from '@/components/ui/loading-spinner'
import { cn } from '@/utils/cn'

const buttonVariants = cva(
  // Presión: al apretar (no al soltar) se encoge un 3 % y se oscurece; al soltar vuelve. Con movimiento reducido solo
  // cambia el tono.
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color,transform,filter] duration-(--mov-rapido) ease-out select-none active:scale-[0.97] active:brightness-90 motion-reduce:active:scale-100 disabled:pointer-events-none disabled:opacity-50 aria-busy:cursor-progress [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-marca text-sobre-marca hover:bg-marca-hover',
        secondary: 'border border-borde-fuerte bg-superficie text-texto hover:bg-fondo',
        ghost: 'text-texto-suave hover:bg-fondo hover:text-texto',
        link: 'text-marca-texto underline-offset-4 hover:underline',
        danger: 'bg-danger text-sobre-danger hover:bg-danger-hover',
        dangerSoft: 'border border-danger/40 bg-danger-suave text-danger-texto hover:bg-danger/15',
        /** Sobre una superficie roja (banner crítico, notificación de emergencia): contorno claro. */
        onDanger:
          'border border-sobre-danger bg-transparent text-sobre-danger hover:bg-sobre-danger hover:text-danger',
        /** Sobre una superficie roja: la acción principal, sólida en claro. */
        onDangerSolid: 'bg-sobre-danger text-danger hover:bg-sobre-danger/90',
      },
      size: {
        sm: 'h-8 px-3 text-xs max-sm:h-10',
        md: 'h-9 px-4 max-sm:h-10',
        lg: 'h-10 px-6 max-sm:h-11',
        icon: 'size-9 max-sm:size-10',
        iconSm: 'size-8 max-sm:size-10',
        /** Junto a un valor de texto: no debe hacer crecer la línea. */
        iconXs: 'size-6 max-sm:size-8 [&_svg]:size-3.5',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
)

interface ButtonProps extends ComponentProps<'button'>, VariantProps<typeof buttonVariants> {
  asChild?: boolean
  loading?: boolean
}

export function Button({
  className,
  variant,
  size,
  asChild,
  loading,
  children,
  disabled,
  ...props
}: ButtonProps) {
  const classes = cn(buttonVariants({ variant, size }), className)

  // Con `asChild` el hijo (por ejemplo un <Link>) recibe las clases; el Slot exige un único elemento.
  if (asChild) {
    return (
      <Slot.Root className={classes} {...props}>
        {children}
      </Slot.Root>
    )
  }

  return (
    <button className={classes} disabled={disabled || loading} aria-busy={loading || undefined} {...props}>
      {loading ? <LoadingSpinner /> : null}
      {children}
    </button>
  )
}

export { buttonVariants }
