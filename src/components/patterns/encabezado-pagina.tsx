import type { ReactNode } from 'react'

import { cn } from '@/utils/cn'
import { useDocumentTitle } from '@/components/motion/tab-title'

import { MarcaDatosDePrueba, useSeccionDePrueba } from './datos-de-prueba'

interface EncabezadoPaginaProps {
  titulo: ReactNode
  descripcion?: ReactNode
  /** Chips o estado junto al título. */
  extra?: ReactNode
  /** Botones de acción alineados a la derecha. */
  acciones?: ReactNode
  className?: string
}

/** Encabezado común de todas las pantallas: título, descripción y acciones; con datos de prueba, el matraz. */
export function EncabezadoPagina({ titulo, descripcion, extra, acciones, className }: EncabezadoPaginaProps) {
  // La pestaña del navegador y el historial indican en qué pantalla se encuentra el usuario.
  useDocumentTitle(typeof titulo === 'string' ? titulo : undefined)
  const dePrueba = useSeccionDePrueba()
  return (
    <header className={cn('flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between', className)}>
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <h1 className="truncate text-[1.75rem] leading-tight font-semibold tracking-tight">{titulo}</h1>
          {dePrueba ? <MarcaDatosDePrueba /> : null}
          {extra}
        </div>
        {descripcion ? <p className="text-sm text-texto-suave">{descripcion}</p> : null}
      </div>
      {acciones ? <div className="flex shrink-0 flex-wrap items-center gap-2">{acciones}</div> : null}
    </header>
  )
}
