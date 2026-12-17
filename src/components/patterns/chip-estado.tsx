import type { ReactNode } from 'react'

import { cn } from '@/utils/cn'

export type TonoEstado = 'neutro' | 'exito' | 'aviso' | 'peligro' | 'info' | 'marca'

const CLASES_TONO: Record<TonoEstado, string> = {
  neutro: 'bg-fondo text-texto-suave ring-borde-fuerte/60',
  exito: 'bg-success-suave text-success-texto ring-success/25',
  aviso: 'bg-alert-suave text-alert-texto ring-alert/25',
  peligro: 'bg-danger-suave text-danger-texto ring-danger/25',
  info: 'bg-info-suave text-info-texto ring-info/25',
  marca: 'bg-marca-suave text-marca-texto ring-marca/25',
}

const CLASES_PUNTO: Record<TonoEstado, string> = {
  neutro: 'bg-texto-tenue',
  exito: 'bg-success',
  aviso: 'bg-alert',
  peligro: 'bg-danger',
  info: 'bg-info',
  marca: 'bg-marca',
}

/** El estado de una fila o de un dato: un punto de color y su nombre. El color nunca va solo: siempre lleva texto. */
export function ChipEstado({
  tono,
  children,
  className,
}: {
  tono: TonoEstado
  children: ReactNode
  className?: string
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset',
        CLASES_TONO[tono],
        className,
      )}
    >
      <span className={cn('size-1.5 rounded-full', CLASES_PUNTO[tono])} aria-hidden />
      {children}
    </span>
  )
}
