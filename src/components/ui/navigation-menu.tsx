import { cva } from 'class-variance-authority'
import { ChevronDown } from 'lucide-react'
import { NavigationMenu as NavigationMenuPrimitive } from 'radix-ui'
import type { ComponentProps } from 'react'

import { cn } from '@/utils/cn'

/**
 * Menú de navegación (shadcn "Navigation Menu"): enlaces agrupados que se despliegan con su descripción.
 * Sirve para accesos rápidos; la navegación principal sigue en el menú lateral.
 */
export function NavigationMenu({
  className,
  children,
  viewport = true,
  ...props
}: ComponentProps<typeof NavigationMenuPrimitive.Root> & { viewport?: boolean }) {
  return (
    <NavigationMenuPrimitive.Root
      data-viewport={viewport}
      className={cn(
        'group/navigation-menu relative flex max-w-max flex-1 items-center justify-center',
        className,
      )}
      {...props}
    >
      {children}
      {viewport ? <NavigationMenuViewport /> : null}
    </NavigationMenuPrimitive.Root>
  )
}

export function NavigationMenuList({
  className,
  ...props
}: ComponentProps<typeof NavigationMenuPrimitive.List>) {
  return (
    <NavigationMenuPrimitive.List
      className={cn('group flex flex-1 list-none items-center justify-center gap-1', className)}
      {...props}
    />
  )
}

export function NavigationMenuItem({
  className,
  ...props
}: ComponentProps<typeof NavigationMenuPrimitive.Item>) {
  return <NavigationMenuPrimitive.Item className={cn('relative', className)} {...props} />
}

export const navigationMenuTriggerStyle = cva(
  'group inline-flex h-9 w-max items-center justify-center rounded-lg px-3 py-2 text-sm font-medium text-texto-suave transition-colors duration-(--mov-rapido) outline-none hover:bg-texto/5 hover:text-texto focus-visible:ring-2 focus-visible:ring-marca disabled:pointer-events-none disabled:opacity-50 data-[state=open]:bg-texto/5 data-[state=open]:text-texto',
)

export function NavigationMenuTrigger({
  className,
  children,
  ...props
}: ComponentProps<typeof NavigationMenuPrimitive.Trigger>) {
  return (
    <NavigationMenuPrimitive.Trigger
      className={cn(navigationMenuTriggerStyle(), 'gap-1', className)}
      {...props}
    >
      {children}
      <ChevronDown
        className="size-3.5 transition-transform duration-(--mov-interaccion) group-data-[state=open]:rotate-180"
        aria-hidden
      />
    </NavigationMenuPrimitive.Trigger>
  )
}

export function NavigationMenuContent({
  className,
  ...props
}: ComponentProps<typeof NavigationMenuPrimitive.Content>) {
  return (
    <NavigationMenuPrimitive.Content
      className={cn(
        'top-0 left-0 w-full p-2 md:absolute md:w-auto',
        'data-[motion^=from-]:animate-menu-entra data-[motion^=to-]:animate-menu-sale',
        className,
      )}
      {...props}
    />
  )
}

export function NavigationMenuViewport({
  className,
  material = 'solido',
  ...props
}: ComponentProps<typeof NavigationMenuPrimitive.Viewport> & {
  /**
   * `vidrio`: el vidrio de la navegación, para un menú que flota sobre el contenido. La refracción, si se quiere, la
   * agrega quien lo usa (app/shell/vidrio-liquido.tsx) con la referencia y los atributos de la vista.
   */
  material?: 'solido' | 'vidrio'
}) {
  return (
    <div className="absolute top-full left-0 z-50 flex justify-center">
      <NavigationMenuPrimitive.Viewport
        className={cn(
          // Sin animación de entrada: dentro de la barra de vidrio (backdrop-filter), Chromium deja de pintar el
          // contenido si la vista se anima con transform. Aparece de inmediato, como un menú nativo.
          'relative mt-2 h-(--radix-navigation-menu-viewport-height) w-full origin-top-left overflow-hidden text-texto md:w-(--radix-navigation-menu-viewport-width)',
          material === 'vidrio'
            ? 'vidrio vidrio-sobre-contenido vidrio-recortado rounded-2xl'
            : 'rounded-xl border border-borde bg-superficie-elevada shadow-elevada',
          className,
        )}
        {...props}
      />
    </div>
  )
}

export function NavigationMenuLink({
  className,
  ...props
}: ComponentProps<typeof NavigationMenuPrimitive.Link>) {
  return (
    <NavigationMenuPrimitive.Link
      className={cn(
        'flex flex-col gap-1 rounded-lg p-2.5 text-sm transition-colors duration-(--mov-rapido) outline-none hover:bg-texto/7 focus-visible:bg-texto/7 focus-visible:ring-2 focus-visible:ring-marca data-[active=true]:bg-texto/7',
        className,
      )}
      {...props}
    />
  )
}

export function NavigationMenuIndicator({
  className,
  ...props
}: ComponentProps<typeof NavigationMenuPrimitive.Indicator>) {
  return (
    <NavigationMenuPrimitive.Indicator
      className={cn('top-full z-[1] flex h-1.5 items-end justify-center overflow-hidden', className)}
      {...props}
    >
      <div className="relative top-[60%] size-2 rotate-45 rounded-tl-sm bg-borde shadow-elevada" />
    </NavigationMenuPrimitive.Indicator>
  )
}
