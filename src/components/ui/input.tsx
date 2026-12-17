import type { ComponentProps } from 'react'

import { cn } from '@/utils/cn'

import { useFieldAttributes } from './field-context'

export function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      {...useFieldAttributes()}
      className={cn(
        'flex h-9 w-full rounded-lg border border-borde-fuerte bg-superficie px-3 py-1 text-sm text-texto shadow-none transition-[border-color,box-shadow] duration-(--mov-rapido) placeholder:text-texto-tenue hover:border-texto-tenue focus-visible:border-marca',
        'disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger aria-invalid:ring-1 aria-invalid:ring-danger',
        className,
      )}
      {...props}
    />
  )
}

export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      {...useFieldAttributes()}
      className={cn(
        'flex min-h-20 w-full rounded-lg border border-borde-fuerte bg-superficie px-3 py-2 text-sm text-texto transition-[border-color,box-shadow] duration-(--mov-rapido) placeholder:text-texto-tenue hover:border-texto-tenue focus-visible:border-marca',
        'disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger',
        className,
      )}
      {...props}
    />
  )
}

/** Lista desplegable nativa con el aspecto de los campos: en el teléfono abre el selector del sistema. */
export function NativeSelect({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      {...useFieldAttributes()}
      className={cn(
        'flex h-9 w-full rounded-lg border border-borde-fuerte bg-superficie px-3 text-sm text-texto transition-[border-color] duration-(--mov-rapido) hover:border-texto-tenue focus-visible:border-marca',
        'disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger aria-invalid:ring-1 aria-invalid:ring-danger',
        className,
      )}
      {...props}
    />
  )
}
