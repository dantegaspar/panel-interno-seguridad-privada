/**
 * El lienzo: la única superficie de una pantalla.
 *
 * Regla: una página = un lienzo. Dentro solo hay secciones, filas de cifras, columnas y listas, separadas por
 * espacio y líneas divisorias; nunca una Card dentro de otra Card. Las Card quedan para elementos sueltos fuera
 * del lienzo (diálogos, avisos).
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

/**
 * La superficie de la página. Sus hijos directos se separan con una línea, no con bordes propios. Recorta con
 * `overflow: clip` y no con `hidden`: así no se vuelve un contenedor de desplazamiento y los encabezados de tabla y
 * el lateral pueden quedarse fijos al desplazar la página.
 */
export function Lienzo({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'divide-y divide-borde overflow-clip rounded-2xl border border-borde bg-superficie shadow-sutil',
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
 * Fila de cifras: una franja baja con líneas de 1 px entre celdas, sin íconos ni cajas. Úsese solo donde un número
 * cambia lo que la persona hace ahora (Inicio, Cobranza); en un listado, el resumen va en una línea de texto.
 */
export function FilaCifras({ columnas = 4, children, className }: FilaCifrasProps) {
  return <div className={cn('grid gap-px bg-borde', CLASES_COLUMNAS[columnas], className)}>{children}</div>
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
    <div className={cn('flex min-w-0 flex-col gap-0.5 bg-superficie px-5 py-3', className)}>
      <span className="truncate text-xs text-texto-suave">{etiqueta}</span>
      <span className={cn('cifras text-lg leading-snug font-semibold', CLASES_VALOR_POR_TONO[tono])}>
        {valor}
      </span>
      {detalle ? <span className="text-xs text-pretty text-texto-tenue">{detalle}</span> : null}
    </div>
  )
}

/**
 * Dos columnas dentro del lienzo: la principal y un lateral de 22 rem, separadas por una línea vertical. En
 * escritorio el lateral acompaña al desplazar: se queda bajo la barra superior mientras la columna principal sigue
 * y, si es más alto que la ventana, se desplaza por dentro.
 */
export function LienzoColumnas({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'grid divide-y divide-borde xl:grid-cols-[1fr_22rem] xl:divide-x xl:divide-y-0',
        'xl:[&>:last-child]:sticky xl:[&>:last-child]:top-(--alto-barra-fija) xl:[&>:last-child]:max-h-[calc(100dvh-var(--alto-barra-fija))] xl:[&>:last-child]:self-start xl:[&>:last-child]:overflow-y-auto',
        className,
      )}
      {...props}
    />
  )
}
