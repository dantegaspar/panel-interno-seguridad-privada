import { X } from 'lucide-react'
import { Dialog as DialogPrimitive } from 'radix-ui'
import { useRef, type ComponentProps } from 'react'

import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'

export const Dialog = DialogPrimitive.Root
export const DialogTrigger = DialogPrimitive.Trigger
export const DialogClose = DialogPrimitive.Close

/**
 * Los diálogos y paneles se abren desde estado (o desde la URL), sin un `Trigger` al que Radix pueda
 * devolver el foco. Se guarda el elemento que tenía el foco al abrir y se le devuelve al cerrar.
 */
function useReturnFocus<T extends ComponentProps<typeof DialogPrimitive.Content>>(props: T) {
  const originRef = useRef<HTMLElement | null>(null)
  return {
    onOpenAutoFocus: (event: Event) => {
      const active = document.activeElement
      originRef.current = active instanceof HTMLElement && active !== document.body ? active : null
      props.onOpenAutoFocus?.(event)
    },
    onCloseAutoFocus: (event: Event) => {
      props.onCloseAutoFocus?.(event)
      if (event.defaultPrevented) return
      const target = originRef.current
      originRef.current = null
      if (target?.isConnected) {
        event.preventDefault()
        target.focus()
      }
    },
  }
}

function CloseLayerButton() {
  const { t } = useTranslation('patrones')
  return (
    <DialogPrimitive.Close
      className="absolute top-4 right-4 rounded-md p-1 text-texto-tenue transition-colors duration-(--mov-rapido) hover:bg-fondo hover:text-texto"
      aria-label={t('cerrar')}
    >
      <X className="size-4" aria-hidden />
    </DialogPrimitive.Close>
  )
}

function DialogOverlay({ className, ...props }: ComponentProps<typeof DialogPrimitive.Overlay>) {
  return (
    <DialogPrimitive.Overlay
      className={cn(
        'fixed inset-0 z-50 bg-black/40 data-[state=closed]:animate-capa-sale data-[state=open]:animate-capa-entra',
        className,
      )}
      {...props}
    />
  )
}

export function DialogContent({
  className,
  children,
  hideClose = false,
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & {
  /** Sin botón de cerrar: para una capa que solo se retira cuando termina lo que espera. */
  hideClose?: boolean
}) {
  const focusHandlers = useReturnFocus(props)
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          'fixed top-1/2 left-1/2 z-50 grid grid-cols-1 max-h-[calc(100dvh-2rem)] w-full max-w-lg -translate-x-1/2 -translate-y-1/2 gap-4 overflow-y-auto overscroll-contain rounded-2xl border border-borde bg-superficie-elevada p-6 shadow-elevada data-[state=closed]:animate-dialogo-sale data-[state=open]:animate-dialogo-entra',
          className,
        )}
        {...props}
        {...focusHandlers}
      >
        {children}
        {hideClose ? null : <CloseLayerButton />}
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

/** Panel lateral: mismo primitivo que el diálogo, anclado a la derecha por defecto. */
export function SheetContent({
  className,
  children,
  side = 'right',
  ...props
}: ComponentProps<typeof DialogPrimitive.Content> & { side?: 'right' | 'left' }) {
  const focusHandlers = useReturnFocus(props)
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          'fixed inset-y-0 z-50 flex w-full max-w-xl flex-col gap-4 overflow-y-auto overscroll-contain bg-superficie-elevada p-6 shadow-elevada',
          // El panel nace en su borde y vuelve a él al cerrarse.
          side === 'right'
            ? 'right-0 border-l border-borde data-[state=closed]:animate-hoja-derecha-sale data-[state=open]:animate-hoja-derecha-entra'
            : 'left-0 border-r border-borde data-[state=closed]:animate-hoja-izquierda-sale data-[state=open]:animate-hoja-izquierda-entra',
          className,
        )}
        {...props}
        {...focusHandlers}
      >
        {children}
        <CloseLayerButton />
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  )
}

export function DialogHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex flex-col gap-1.5 text-left', className)} {...props} />
}

export function DialogFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div className={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)} {...props} />
  )
}

export function DialogTitle({ className, ...props }: ComponentProps<typeof DialogPrimitive.Title>) {
  return <DialogPrimitive.Title className={cn('text-lg leading-none font-semibold', className)} {...props} />
}

export function DialogDescription({
  className,
  ...props
}: ComponentProps<typeof DialogPrimitive.Description>) {
  return <DialogPrimitive.Description className={cn('text-sm text-texto-suave', className)} {...props} />
}
