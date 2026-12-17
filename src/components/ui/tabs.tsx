import { Tabs as TabsPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'

import { cn } from '@/utils/cn'

/**
 * Pestañas (shadcn "Tabs"): secciones de una misma pantalla que se turnan sin recargar.
 * La pestaña activa se distingue por superficie y sombra, no solo por color. El riel es un velo del color del texto,
 * no un gris fijo: se ve igual sobre el fondo de la página (con el reflector detrás) que dentro de un diálogo.
 */
export const Tabs = TabsPrimitive.Root

export function TabsList({ className, ...props }: ComponentProps<typeof TabsPrimitive.List>) {
  return (
    <TabsPrimitive.List
      className={cn(
        'inline-flex h-9 w-fit items-center justify-center gap-1 rounded-lg bg-texto/[0.05] p-1 text-texto-suave',
        className,
      )}
      {...props}
    />
  )
}

export function TabsTrigger({ className, ...props }: ComponentProps<typeof TabsPrimitive.Trigger>) {
  return (
    <TabsPrimitive.Trigger
      className={cn(
        'inline-flex h-full flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-md border border-transparent px-3 text-sm font-medium whitespace-nowrap transition-[background-color,border-color,color] duration-(--mov-rapido) select-none',
        'hover:text-texto focus-visible:border-marca focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
        'data-[state=active]:border-borde data-[state=active]:bg-superficie data-[state=active]:text-texto data-[state=active]:shadow-sutil dark:data-[state=active]:bg-white/10',
        '[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-4',
        className,
      )}
      {...props}
    />
  )
}

export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      className={cn('mt-2 outline-none focus-visible:outline-2 focus-visible:outline-marca', className)}
      {...props}
    />
  )
}
