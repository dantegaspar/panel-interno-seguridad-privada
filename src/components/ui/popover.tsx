import { Popover as PopoverPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'

import { cn } from '@/utils/cn'

/**
 * Popover (shadcn "Popover"): un panel flotante anclado a un control, para filtros cortos o detalles.
 * Comparte la superficie de los menús: borde, sombra elevada y esquinas de 16 px.
 */
export const Popover = PopoverPrimitive.Root
export const PopoverTrigger = PopoverPrimitive.Trigger
export const PopoverAnchor = PopoverPrimitive.Anchor

export function PopoverContent({
  className,
  align = 'center',
  sideOffset = 4,
  ...props
}: ComponentProps<typeof PopoverPrimitive.Content>) {
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        align={align}
        sideOffset={sideOffset}
        className={cn(
          'z-50 w-72 origin-(--radix-popover-content-transform-origin) overscroll-contain rounded-xl border border-borde bg-superficie-elevada p-4 text-texto shadow-elevada outline-none data-[state=closed]:animate-menu-sale data-[state=open]:animate-menu-entra',
          className,
        )}
        {...props}
      />
    </PopoverPrimitive.Portal>
  )
}
