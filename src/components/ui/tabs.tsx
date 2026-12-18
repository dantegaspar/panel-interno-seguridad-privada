import { Tabs as TabsPrimitive } from 'radix-ui'
import { createContext, useContext, useId, useMemo, useState, type ComponentProps } from 'react'

import { cn } from '@/utils/cn'
import { IndicadorActivo } from '@/components/motion/indicador-activo'

/** La pestaña elegida y el nombre de su marca, para que la marca se deslice solo entre pestañas del mismo grupo. */
const ContextoPestanas = createContext<{ valor: string | undefined; grupo: string } | null>(null)

/**
 * Pestañas (shadcn "Tabs"): secciones de una misma pantalla que se turnan sin recargar.
 * La pestaña activa se distingue por superficie y sombra, no solo por color, y al elegir otra esa superficie se
 * desliza hasta ella. El riel es un velo del color del texto, no un gris fijo: se ve igual sobre el fondo de la
 * página (con el reflector detrás) que dentro de un diálogo. Acepta `value` (controlado) o `defaultValue`.
 */
export function Tabs({
  value,
  defaultValue,
  onValueChange,
  ...props
}: ComponentProps<typeof TabsPrimitive.Root>) {
  const [propio, setPropio] = useState(defaultValue)
  const valor = value ?? propio
  const id = useId()
  const contexto = useMemo(() => ({ valor, grupo: `${id}-pestana` }), [valor, id])
  return (
    <ContextoPestanas.Provider value={contexto}>
      <TabsPrimitive.Root
        value={valor}
        onValueChange={(nuevo) => {
          setPropio(nuevo)
          onValueChange?.(nuevo)
        }}
        {...props}
      />
    </ContextoPestanas.Provider>
  )
}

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

export function TabsTrigger({
  className,
  value,
  children,
  ...props
}: ComponentProps<typeof TabsPrimitive.Trigger>) {
  const contexto = useContext(ContextoPestanas)
  return (
    <TabsPrimitive.Trigger
      value={value}
      className={cn(
        'relative inline-flex h-full flex-1 cursor-pointer items-center justify-center rounded-md border border-transparent px-3 text-sm font-medium whitespace-nowrap transition-[border-color,color] duration-(--mov-rapido) select-none',
        'hover:text-texto focus-visible:border-marca focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50',
        'data-[state=active]:text-texto',
        '[&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*=size-])]:size-4',
        className,
      )}
      {...props}
    >
      {contexto && contexto.valor === value ? (
        <IndicadorActivo
          grupo={contexto.grupo}
          radio={6}
          className="border border-borde bg-superficie shadow-sutil dark:bg-white/10"
        />
      ) : null}
      <span className="relative inline-flex items-center gap-1.5">{children}</span>
    </TabsPrimitive.Trigger>
  )
}

/** El contenido de la pestaña elegida aparece fundiéndose: se nota que cambió sin que nada se desplace. */
export function TabsContent({ className, ...props }: ComponentProps<typeof TabsPrimitive.Content>) {
  return (
    <TabsPrimitive.Content
      className={cn(
        'mt-2 animate-capa-entra outline-none focus-visible:outline-2 focus-visible:outline-marca',
        className,
      )}
      {...props}
    />
  )
}
