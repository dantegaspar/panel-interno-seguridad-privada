import { Popover as PopoverPrimitive, Tooltip as TooltipPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'

import { cn } from '@/utils/cn'

export const TooltipProvider = TooltipPrimitive.Provider
export const Tooltip = TooltipPrimitive.Root
export const TooltipTrigger = TooltipPrimitive.Trigger

export function TooltipContent({
  className,
  sideOffset = 4,
  ...props
}: ComponentProps<typeof TooltipPrimitive.Content>) {
  return (
    <TooltipPrimitive.Portal>
      <TooltipPrimitive.Content
        sideOffset={sideOffset}
        className={cn(
          'z-50 origin-(--radix-tooltip-content-transform-origin) rounded-lg bg-texto px-3 py-1.5 text-xs text-fondo shadow-elevada data-[state=closed]:animate-menu-sale data-[state=delayed-open]:animate-menu-entra data-[state=instant-open]:animate-menu-entra',
          className,
        )}
        {...props}
      />
    </TooltipPrimitive.Portal>
  )
}

export const Popover = PopoverPrimitive.Root
export const PopoverTrigger = PopoverPrimitive.Trigger

export function PopoverContent({
  className,
  align = 'start',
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
