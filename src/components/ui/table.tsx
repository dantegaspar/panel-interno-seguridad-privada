import { useLayoutEffect, useRef, useState, type ComponentProps, type RefObject } from 'react'

import { cn } from '@/utils/cn'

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
      <table className={cn('w-full caption-bottom text-sm', className)} {...props} />
    </div>
  )
}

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
