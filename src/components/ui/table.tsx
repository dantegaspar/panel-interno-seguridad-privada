import { motion } from 'motion/react'
import {
  createContext,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentProps,
  type RefObject,
} from 'react'

import { cn } from '@/utils/cn'
import { rowPresence, SPRING } from '@/components/motion/variants'

/**
 * La tabla y su contenedor. Mientras la tabla cabe, el contenedor no recorta nada y el encabezado se queda fijo
 * bajo la barra superior al desplazar la página. Si no cabe, el contenedor se desplaza a lo ancho y lo que se queda
 * fijo es la primera columna, para no perder de vista de qué fila es cada dato. Los estilos están en `styles.css`
 * (`.tabla-contenedor`).
 */
export function Table({ className, ...props }: ComponentProps<'table'>) {
  const contenedor = useRef<HTMLDivElement>(null)
  const desborda = useDesbordeHorizontal(contenedor)
  return (
    <div ref={contenedor} data-desborda={desborda || undefined} className="tabla-contenedor relative w-full">
      <ContextoDesborde.Provider value={desborda}>
        <table className={cn('w-full caption-bottom text-sm', className)} {...props} />
      </ContextoDesborde.Provider>
    </div>
  )
}

/** Si la tabla se desplaza a lo ancho (y su primera columna se queda fija con el fondo de la página). */
const ContextoDesborde = createContext(false)

/** Si la tabla es más ancha que su contenedor. Se mide antes de pintar para no mostrar un recorte de un cuadro. */
function useDesbordeHorizontal(contenedor: RefObject<HTMLDivElement | null>) {
  const [desborda, setDesborda] = useState(false)
  useLayoutEffect(() => {
    const caja = contenedor.current
    const tabla = caja?.firstElementChild
    if (!caja || !(tabla instanceof HTMLElement) || typeof ResizeObserver === 'undefined') return
    const medir = () => setDesborda(tabla.offsetWidth > caja.clientWidth + 1)
    medir()
    const observador = new ResizeObserver(medir)
    observador.observe(caja)
    observador.observe(tabla)
    return () => observador.disconnect()
  }, [contenedor])
  return desborda
}

export function TableHeader({ className, ...props }: ComponentProps<'thead'>) {
  return <thead className={className} {...props} />
}

export function TableBody({ className, ...props }: ComponentProps<'tbody'>) {
  return <tbody className={cn('[&_tr:last-child]:border-0', className)} {...props} />
}

export function TableRow({ className, ...props }: ComponentProps<'tr'>) {
  return (
    <tr
      className={cn(
        'border-b border-borde transition-colors duration-(--mov-rapido) data-[expandida]:bg-texto/[0.025] data-[interactiva]:hover:bg-texto/[0.04] data-[interactiva]:active:bg-texto/[0.07] data-[state=selected]:bg-marca-suave/40',
        className,
      )}
      {...props}
    />
  )
}

const MotionTableRow = motion.create(TableRow)

/**
 * Fila de una lista que cambia (filtros, búsqueda): entra y sale fundiéndose y, cuando otras salen, se recoloca con
 * un resorte sin rebote en lugar de saltar. Va dentro de `<AnimatePresence initial={false}>` (así no se anima al
 * cargar) y la tabla dentro de un `<LayoutGroup>`, que avisa a las demás filas cuando una termina de salir.
 * Si la tabla se desplaza a lo ancho, las filas no se desplazan al recolocarse: su primera celda pinta el fondo fijo
 * de la página y un `transform` en la fila lo descuadraría.
 */
export function AnimatedTableRow(props: ComponentProps<typeof MotionTableRow>) {
  const desborda = useContext(ContextoDesborde)
  return (
    <MotionTableRow
      layout={desborda ? false : 'position'}
      variants={rowPresence}
      initial="hidden"
      animate="visible"
      exit="exit"
      transition={{ layout: SPRING.layout }}
      {...props}
    />
  )
}

export function TableHead({ className, ...props }: ComponentProps<'th'>) {
  return (
    <th
      className={cn(
        'h-11 px-3 text-left align-middle text-xs font-medium whitespace-nowrap text-texto-suave',
        className,
      )}
      {...props}
    />
  )
}

export function TableCell({ className, ...props }: ComponentProps<'td'>) {
  return <td className={cn('px-3 py-3.5 align-middle', className)} {...props} />
}
