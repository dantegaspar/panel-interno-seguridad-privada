/**
 * El lienzo: el fondo mate de la página. Sobre él van directo el título de la página, las cifras y el encabezado de
 * cada sección; lo que se recorre o se llena (tablas, listas, formularios) va sobre una tarjeta (`Card`, o
 * `TableCard` para una tabla). Un solo nivel de superficie: ni una tarjeta que envuelva toda la pantalla ni una
 * tarjeta dentro de otra (Dante, 17 dic 2026); dentro de una tarjeta se separa con líneas y aire.
 *
 * Niveles, de mayor a menor:
 * 1. El título de la página y su acción principal (`EncabezadoPagina`).
 * 2. Las cifras que piden actuar ahora (`FilaCifras`), solo en Inicio y Cobranza, directo sobre el lienzo.
 * 3. Las secciones (`LienzoSeccion`): título, una línea de resumen y acciones sobre el lienzo; debajo, su tarjeta.
 * 4. El lateral (`LienzoColumnas`): lo secundario, más angosto.
 *
 * Lo cercano se agrupa con poco aire y lo distinto se separa con mucho (proximidad). Diálogos, hojas y menús siguen
 * con su superficie: flotan sobre la página.
 */
import { useId, type ComponentProps, type ReactNode } from 'react'

import { cn } from '@/utils/cn'

import type { TonoEstado } from './chip-estado'

/** Solo lo que pide atención cambia de color; lo demás queda en el color del texto para no hacer ruido. */
const CLASES_VALOR_POR_TONO: Record<TonoEstado, string> = {
  neutro: 'text-texto',
  exito: 'text-texto',
  info: 'text-texto',
  marca: 'text-texto',
  aviso: 'text-alert-texto',
  peligro: 'text-danger-texto',
}

/** El cuerpo de la página: las secciones una debajo de otra, separadas por aire y no por cajas. */
export function Lienzo({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex min-w-0 flex-col gap-12', className)} {...props} />
}

interface LienzoSeccionProps {
  /** Se omite cuando la página tiene una sola sección: repetiría el título de la página. */
  titulo?: ReactNode
  /** Una línea de resumen (conteos), no una explicación. */
  descripcion?: ReactNode
  /** Botones o filtros a la derecha del encabezado. */
  acciones?: ReactNode
  children?: ReactNode
  className?: string
}

/** Una sección: el encabezado opcional sobre el lienzo y, debajo, su contenido. La sección no tiene borde ni fondo. */
export function LienzoSeccion({ titulo, descripcion, acciones, children, className }: LienzoSeccionProps) {
  const idTitulo = useId()
  const hayEncabezado = Boolean(titulo || descripcion || acciones)
  return (
    <section
      className={cn('flex min-w-0 flex-col gap-4', className)}
      aria-labelledby={titulo ? idTitulo : undefined}
    >
      {hayEncabezado ? (
        <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
          <div className="flex min-w-0 flex-col gap-0.5">
            {titulo ? (
              <h2 id={idTitulo} className="text-lg leading-snug font-semibold tracking-tight">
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
  2: 'grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'grid-cols-2 lg:grid-cols-4',
}

interface FilaCifrasProps {
  /** Columnas en escritorio. En el teléfono, dos (o una si son tres, para no dejar un hueco). */
  columnas?: 2 | 3 | 4
  children: ReactNode
  className?: string
}

/**
 * Fila de cifras sobre el fondo: cada una bajo una línea de 1 px, sin cajas ni íconos. Úsese solo donde un número
 * cambia lo que la persona hace ahora (Inicio, Cobranza); en un listado, el resumen va en una línea de texto.
 */
export function FilaCifras({ columnas = 4, children, className }: FilaCifrasProps) {
  return <div className={cn('grid gap-x-8 gap-y-6', CLASES_COLUMNAS[columnas], className)}>{children}</div>
}

interface CifraProps {
  etiqueta: ReactNode
  valor: ReactNode
  detalle?: ReactNode
  /** Solo `aviso` y `peligro` pintan el número; el resto queda neutro. */
  tono?: TonoEstado
  className?: string
}

/** Una cifra que se lee de un vistazo: qué es, cuánto y, debajo, el contexto que ayuda a decidir. */
export function Cifra({ etiqueta, valor, detalle, tono = 'neutro', className }: CifraProps) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1 border-t border-borde-fuerte/70 pt-3', className)}>
      <span className="truncate text-sm text-texto-suave">{etiqueta}</span>
      <span
        className={cn(
          'cifras text-2xl leading-tight font-semibold tracking-tight',
          CLASES_VALOR_POR_TONO[tono],
        )}
      >
        {valor}
      </span>
      {detalle ? <span className="text-xs text-pretty text-texto-tenue">{detalle}</span> : null}
    </div>
  )
}

/**
 * Dos columnas: la principal y un lateral angosto para lo secundario. En escritorio el lateral acompaña al desplazar:
 * se queda bajo la barra superior mientras la columna principal sigue y, si es más alto que la ventana, se desplaza
 * por dentro.
 */
export function LienzoColumnas({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'grid gap-12 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-8',
        'xl:[&>:last-child]:sticky xl:[&>:last-child]:top-[calc(var(--alto-barra-fija)+1.5rem)] xl:[&>:last-child]:max-h-[calc(100dvh-var(--alto-barra-fija)-3rem)] xl:[&>:last-child]:self-start xl:[&>:last-child]:overflow-y-auto',
        className,
      )}
      {...props}
    />
  )
}
