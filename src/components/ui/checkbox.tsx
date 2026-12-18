import { Checkbox as CheckboxPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'

import { cn } from '@/utils/cn'

/**
 * Casilla (shadcn "Checkbox"). Al marcarla, la caja se llena con el color de marca y la palomita se traza de
 * izquierda a derecha (`.marca-trazo` en `app/styles.css`); al presionarla se encoge apenas. Con movimiento reducido
 * la palomita aparece completa. Se asocia a su texto con `id` y `<label htmlFor>`.
 */
export function Checkbox({ className, ...props }: ComponentProps<typeof CheckboxPrimitive.Root>) {
  return (
    <CheckboxPrimitive.Root
      className={cn(
        'inline-flex size-4 shrink-0 cursor-pointer items-center justify-center rounded-[0.3rem] border border-borde-fuerte bg-superficie text-sobre-marca transition-[background-color,border-color,transform] duration-(--mov-rapido) ease-out',
        'hover:border-texto-tenue active:scale-90 motion-reduce:active:scale-100',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca',
        'data-[state=checked]:border-marca data-[state=checked]:bg-marca',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <CheckboxPrimitive.Indicator className="flex">
        <svg viewBox="0 0 16 16" fill="none" className="size-3.5" aria-hidden>
          <path
            d="M3.5 8.5 6.5 11.5 12.5 4.5"
            pathLength={1}
            className="marca-trazo"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </CheckboxPrimitive.Indicator>
    </CheckboxPrimitive.Root>
  )
}
