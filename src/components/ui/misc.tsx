import { Separator as SeparatorPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'

import { cn } from '@/utils/cn'
import { getInitials } from '@/utils/format'

export function Separator({
  className,
  orientation = 'horizontal',
  ...props
}: ComponentProps<typeof SeparatorPrimitive.Root>) {
  return (
    <SeparatorPrimitive.Root
      decorative
      orientation={orientation}
      className={cn(
        'shrink-0 bg-borde',
        orientation === 'horizontal' ? 'h-px w-full' : 'h-full w-px',
        className,
      )}
      {...props}
    />
  )
}

interface SkeletonProps extends ComponentProps<'div'> {
  /** Milisegundos de retraso del brillo: filas consecutivas lo reciben como una onda, no todas a la vez. */
  delay?: number
}

/** Marcador de carga con la forma del contenido que viene; el brillo vive en `.esqueleto` (app/styles.css). */
export function Skeleton({ className, delay, style, ...props }: SkeletonProps) {
  return (
    <div
      className={cn('esqueleto rounded-lg', className)}
      style={delay ? { ...style, ['--retraso' as string]: `${delay}ms` } : style}
      aria-hidden
      {...props}
    />
  )
}

export function Avatar({ name, className }: { name: string; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-marca-suave text-xs font-semibold text-marca-texto',
        className,
      )}
      aria-hidden
    >
      {getInitials(name)}
    </span>
  )
}

export function Kbd({ children }: { children: string }) {
  return (
    <kbd
      translate="no"
      className="rounded border border-borde-fuerte bg-fondo px-1.5 py-0.5 font-mono text-xs text-texto-suave"
    >
      {children}
    </kbd>
  )
}
