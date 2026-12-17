/**
 * El lienzo: la única superficie de una pantalla.
 *
 * Regla: una página = un lienzo. Dentro solo hay secciones, filas de cifras, columnas y listas, separadas por
 * espacio y líneas divisorias; nunca una Card dentro de otra Card. Las Card quedan para elementos sueltos fuera
 * del lienzo (diálogos, avisos).
 */
import type { LucideIcon } from 'lucide-react'
import { useId, type ComponentProps, type ReactNode } from 'react'

import { cn } from '@/utils/cn'

import type { TonoEstado } from './chip-estado'

/** Fondo suave del ícono según el tono del chip de estado; el color nunca va solo: siempre acompaña a un texto. */
export const CLASES_ICONO_POR_TONO: Record<TonoEstado, string> = {
  neutro: 'bg-fondo text-texto-suave',
  exito: 'bg-success-suave text-success-texto',
  aviso: 'bg-alert-suave text-alert-texto',
  peligro: 'bg-danger-suave text-danger-texto',
  info: 'bg-info-suave text-info-texto',
  marca: 'bg-marca-suave text-marca-texto',
}

/** La superficie de la página. Sus hijos directos se separan con una línea, no con bordes propios. */
export function Lienzo({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'divide-y divide-borde overflow-hidden rounded-2xl border border-borde bg-superficie shadow-sutil',
        className,
      )}
      {...props}
    />
  )
}

interface LienzoSeccionProps {
  titulo?: ReactNode
  descripcion?: ReactNode
  /** Botones o filtros a la derecha del encabezado. */
  acciones?: ReactNode
  children?: ReactNode
  className?: string
}

/** Una franja del lienzo: encabezado opcional y contenido. No tiene borde ni fondo propio. */
export function LienzoSeccion({ titulo, descripcion, acciones, children, className }: LienzoSeccionProps) {
  const idTitulo = useId()
  const hayEncabezado = Boolean(titulo || descripcion || acciones)
  return (
    <section
      className={cn('flex flex-col gap-4 p-5 sm:p-6', className)}
      aria-labelledby={titulo ? idTitulo : undefined}
    >
      {hayEncabezado ? (
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex min-w-0 flex-col gap-1">
            {titulo ? (
              <h2 id={idTitulo} className="text-base font-semibold">
                {titulo}
              </h2>
            ) : null}
            {descripcion ? <p className="text-sm text-texto-suave">{descripcion}</p> : null}
          </div>
          {acciones ? <div className="flex shrink-0 flex-wrap items-center gap-2">{acciones}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  )
}

const CLASES_COLUMNAS: Record<2 | 3 | 4, string> = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-2 xl:grid-cols-4',
}

interface FilaCifrasProps {
  /** Columnas en escritorio; en móvil siempre es una. */
  columnas?: 2 | 3 | 4
  children: ReactNode
  className?: string
}

/**
 * Fila de cifras que reemplaza las tarjetas de KPI. Las celdas se separan con líneas de 1 px: el hueco del grid
 * deja ver el color del borde y funciona igual con una fila que con varias, sin cajas.
 */
export function FilaCifras({ columnas = 4, children, className }: FilaCifrasProps) {
  return <div className={cn('grid gap-px bg-borde', CLASES_COLUMNAS[columnas], className)}>{children}</div>
}

interface CifraProps {
  etiqueta: ReactNode
  valor: ReactNode
  detalle?: ReactNode
  icono: LucideIcon
  tono?: TonoEstado
  className?: string
}

/** Una cifra que se lee de un vistazo: qué es, cuánto y, debajo, el contexto que ayuda a decidir. */
export function Cifra({ etiqueta, valor, detalle, icono: Icono, tono = 'neutro', className }: CifraProps) {
  return (
    <div className={cn('flex items-start gap-4 bg-superficie p-5', className)}>
      <span
        className={cn(
          'flex size-10 shrink-0 items-center justify-center rounded-xl',
          CLASES_ICONO_POR_TONO[tono],
        )}
      >
        <Icono className="size-5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm text-texto-suave">{etiqueta}</span>
        <span className="cifras text-2xl font-semibold tracking-tight">{valor}</span>
        {detalle ? <span className="text-xs text-texto-tenue">{detalle}</span> : null}
      </div>
    </div>
  )
}

/** Dos columnas dentro del lienzo: la principal y un lateral de 22 rem, separadas por una línea vertical. */
export function LienzoColumnas({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'grid divide-y divide-borde xl:grid-cols-[1fr_22rem] xl:divide-x xl:divide-y-0',
        className,
      )}
      {...props}
    />
  )
}
