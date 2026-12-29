import type { ComponentProps } from 'react'

import { cn } from '@/utils/cn'

interface SwitchProps extends Omit<ComponentProps<'button'>, 'onChange' | 'role' | 'type'> {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
}

/**
 * Interruptor accesible (`role="switch"`) con área de toque de al menos 48 px y transición que respeta
 * «reducir movimiento». Debe acompañarse siempre de una etiqueta visible y estado textual.
 */
export function Switch({ checked, onCheckedChange, disabled, className, ...props }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onCheckedChange(!checked)}
      className={cn(
        'group inline-flex min-h-12 min-w-12 shrink-0 cursor-pointer items-center justify-center rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-marca disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      {...props}
    >
      <span
        aria-hidden
        className={cn(
          'relative inline-flex h-6 w-11 items-center rounded-full border p-0.5 transition-[background-color,border-color] duration-(--mov-rapido) ease-out motion-reduce:transition-none',
          checked ? 'border-marca bg-marca' : 'border-texto-tenue bg-fondo',
        )}
      >
        <span
          className={cn(
            'size-4.5 rounded-full transition-[background-color,transform] duration-(--mov-rapido) ease-out motion-reduce:transition-none',
            checked ? 'translate-x-5 bg-sobre-marca' : 'translate-x-0 bg-texto-tenue',
          )}
        />
      </span>
    </button>
  )
}
