import { Check, ChevronDown, ChevronUp } from 'lucide-react'
import { Select as SelectPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'

import { cn } from '@/utils/cn'

import { useFieldAttributes } from './field-context'

/**
 * Radix Select no acepta `value=""` en una opción. Este valor interno representa la opción vacía
 * y se traduce a cadena vacía en formularios, filtros y URL.
 */
export const VALOR_SELECT_VACIO = '__select_vacio__'

export function valorParaSelect(valor: string): string {
  return valor === '' ? VALOR_SELECT_VACIO : valor
}

export function valorDesdeSelect(valor: string): string {
  return valor === VALOR_SELECT_VACIO ? '' : valor
}

export const Select = SelectPrimitive.Root
export const SelectGroup = SelectPrimitive.Group
export const SelectValue = SelectPrimitive.Value

export function SelectTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof SelectPrimitive.Trigger>) {
  return (
    <SelectPrimitive.Trigger
      {...useFieldAttributes()}
      className={cn(
        'flex h-9 w-full min-w-0 cursor-pointer items-center justify-between gap-2 rounded-lg border border-borde-fuerte bg-superficie px-3 text-left text-sm text-texto transition-[border-color,box-shadow] duration-(--mov-rapido) hover:border-texto-tenue focus-visible:border-marca max-sm:h-11',
        'disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-danger aria-invalid:ring-1 aria-invalid:ring-danger',
        'data-[placeholder]:text-texto-tenue [&>span]:min-w-0 [&>span]:truncate',
        className,
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <ChevronDown className="size-4 shrink-0 text-texto-tenue" aria-hidden />
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  )
}

export function SelectScrollUpButton({
  className,
  ...props
}: ComponentProps<typeof SelectPrimitive.ScrollUpButton>) {
  return (
    <SelectPrimitive.ScrollUpButton
      className={cn('flex cursor-default items-center justify-center py-1 text-texto-tenue', className)}
      {...props}
    >
      <ChevronUp className="size-4" aria-hidden />
    </SelectPrimitive.ScrollUpButton>
  )
}

export function SelectScrollDownButton({
  className,
  ...props
}: ComponentProps<typeof SelectPrimitive.ScrollDownButton>) {
  return (
    <SelectPrimitive.ScrollDownButton
      className={cn('flex cursor-default items-center justify-center py-1 text-texto-tenue', className)}
      {...props}
    >
      <ChevronDown className="size-4" aria-hidden />
    </SelectPrimitive.ScrollDownButton>
  )
}

/**
 * Panel opaco (`bg-superficie-elevada`) abierto debajo del campo: evita la lista translúcida nativa
 * de macOS sobre el anillo de enfoque y queda por encima de diálogos (`z-50`).
 */
export function SelectContent({
  className,
  children,
  position = 'popper',
  side = 'bottom',
  sideOffset = 4,
  ...props
}: ComponentProps<typeof SelectPrimitive.Content>) {
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        position={position}
        side={side}
        sideOffset={sideOffset}
        className={cn(
          'relative z-60 flex max-h-[min(20rem,var(--radix-select-content-available-height))] min-w-32 max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-xl border border-borde bg-superficie-elevada text-texto shadow-elevada outline-none',
          'origin-(--radix-select-content-transform-origin) data-[state=closed]:animate-menu-sale data-[state=open]:animate-menu-entra',
          position === 'popper' && 'min-w-(--radix-select-trigger-width)',
          className,
        )}
        {...props}
      >
        <SelectScrollUpButton />
        <SelectPrimitive.Viewport
          className={cn(
            'min-h-0 flex-1 overflow-y-auto p-1',
            position === 'popper' && 'w-full min-w-(--radix-select-trigger-width)',
          )}
        >
          {children}
        </SelectPrimitive.Viewport>
        <SelectScrollDownButton />
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  )
}

export function SelectLabel({ className, ...props }: ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      className={cn('px-2 py-1.5 text-xs font-medium text-texto-tenue', className)}
      {...props}
    />
  )
}

export function SelectItem({ className, children, ...props }: ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      className={cn(
        'relative flex min-h-8 w-full cursor-pointer items-center rounded-lg py-1.5 pr-8 pl-2 text-sm text-texto outline-none select-none max-sm:min-h-11',
        'data-[disabled]:pointer-events-none data-[disabled]:opacity-50 data-[highlighted]:bg-texto/7 data-[highlighted]:text-texto data-[state=checked]:font-medium',
        className,
      )}
      {...props}
    >
      <span className="absolute right-2 flex size-3.5 items-center justify-center">
        <SelectPrimitive.ItemIndicator>
          <Check className="size-4 text-marca-texto" aria-hidden />
        </SelectPrimitive.ItemIndicator>
      </span>
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
    </SelectPrimitive.Item>
  )
}

export function SelectSeparator({ className, ...props }: ComponentProps<typeof SelectPrimitive.Separator>) {
  return <SelectPrimitive.Separator className={cn('-mx-1 my-1 h-px bg-borde', className)} {...props} />
}
