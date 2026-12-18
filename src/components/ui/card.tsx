import { createContext, useContext, type ComponentProps } from 'react'

import { cn } from '@/utils/cn'

/** Si lo que se dibuja ya está sobre una tarjeta. */
const ContextoTarjeta = createContext(false)

/**
 * Tarjeta: la superficie donde va una tabla, una lista o un formulario sobre el lienzo. Un solo nivel: una tarjeta no
 * va dentro de otra (Dante, 17 dic 2026). Lo que ya está sobre una tarjeta se separa con líneas y aire, no con otra
 * caja; en desarrollo, anidarla avisa en la consola.
 */
export function Card({ className, ...props }: ComponentProps<'div'>) {
  const anidada = useContext(ContextoTarjeta)
  if (anidada && import.meta.env.DEV) {
    console.error(
      'Tarjeta dentro de otra tarjeta: no se anidan. Separe el contenido con líneas y aire (src/components/patterns/lienzo.tsx).',
    )
  }
  return (
    <ContextoTarjeta.Provider value>
      <div
        className={cn('rounded-xl border border-borde bg-superficie text-texto shadow-sutil', className)}
        {...props}
      />
    </ContextoTarjeta.Provider>
  )
}

export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-1 p-5 pb-3', className)} {...props} />
}

export function CardTitle({ className, children, ...props }: ComponentProps<'h3'>) {
  return (
    <h3 className={cn('text-base leading-none font-semibold', className)} {...props}>
      {children}
    </h3>
  )
}

export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p className={cn('text-sm text-texto-suave', className)} {...props} />
}

export function CardContent({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('p-5 pt-0', className)} {...props} />
}

export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex items-center gap-2 p-5 pt-0', className)} {...props} />
}
