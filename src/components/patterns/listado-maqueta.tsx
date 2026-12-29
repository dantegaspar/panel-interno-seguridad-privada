import { Search } from 'lucide-react'
import { AnimatePresence, LayoutGroup } from 'motion/react'
import { useId, useMemo, useState, type ReactNode } from 'react'

import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'
import { Input } from '@/components/ui/input'
import {
  AnimatedTableRow,
  Table,
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'

import { EstadoVacio } from './estados'
import { CLASES_CELDA_POR_NIVEL, type NivelColumna } from './tabla-datos-columnas'

export interface ColumnaMaqueta<Fila> {
  clave: string
  encabezado: ReactNode
  celda: (fila: Fila) => ReactNode
  nivel?: NivelColumna
  alinear?: 'derecha'
}

interface ListadoMaquetaProps<Fila> {
  columnas: readonly ColumnaMaqueta<Fila>[]
  filas: readonly Fila[]
  obtenerId: (fila: Fila) => string
  /** El texto en el que busca el cuadro de búsqueda; sin él, no hay cuadro. */
  textoBusqueda?: (fila: Fila) => string
  /** Filtros o botones a la derecha del buscador. */
  herramientas?: ReactNode
  /** Menú de la fila (normalmente `MenuFila`): una última columna estrecha. */
  accionesFila?: (fila: Fila) => ReactNode
  /**
   * Abre el detalle de la fila. La primera celda se vuelve un botón que cubre toda la fila, así se abre con un clic
   * en cualquier parte o con Enter desde el teclado.
   */
  alSeleccionar?: (fila: Fila) => void
  /** El nombre de la fila para el lector de pantalla del botón de detalle. */
  nombreFila?: (fila: Fila) => string
  className?: string
}

function normalizar(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/**
 * Lista de las pantallas maquetadas: el buscador sobre el lienzo y, debajo, la tabla (o el estado vacío) en su
 * tarjeta, dentro de una `LienzoSeccion`. Filtra en el navegador; al conectar con el API se cambia por la
 * tabla con paginación del servidor. Al buscar o filtrar, las filas que sobran se desvanecen y las demás suben a su
 * lugar.
 */
export function ListadoMaqueta<Fila>({
  columnas,
  filas,
  obtenerId,
  textoBusqueda,
  herramientas,
  accionesFila,
  alSeleccionar,
  nombreFila,
  className,
}: ListadoMaquetaProps<Fila>) {
  const { t } = useTranslation('patrones')
  const idBuscador = useId()
  const [busqueda, setBusqueda] = useState('')
  const visibles = useMemo(() => {
    const termino = normalizar(busqueda.trim())
    if (!termino || !textoBusqueda) return filas
    return filas.filter((fila) => normalizar(textoBusqueda(fila)).includes(termino))
  }, [busqueda, filas, textoBusqueda])

  return (
    <div className={cn('@container flex flex-col gap-4', className)}>
      {textoBusqueda || herramientas ? (
        <div className="flex flex-wrap items-center gap-3">
          {textoBusqueda ? (
            <div className="relative w-full max-w-xs">
              <label htmlFor={idBuscador} className="sr-only">
                {t('listado.buscar')}
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-texto-tenue"
                aria-hidden
              />
              <Input
                id={idBuscador}
                type="search"
                value={busqueda}
                onChange={(evento) => setBusqueda(evento.target.value)}
                placeholder={t('listado.buscar')}
                className="pl-9"
              />
            </div>
          ) : null}
          {herramientas ? (
            <div className="ml-auto flex flex-wrap items-center gap-2">{herramientas}</div>
          ) : null}
        </div>
      ) : null}
      <TableCard>
        {visibles.length === 0 ? (
          <EstadoVacio titulo={t('listado.sinResultados')} className="border-0" />
        ) : (
          <LayoutGroup>
            <Table className="text-tabla">
              <TableHeader>
                <TableRow>
                  {columnas.map((columna) => (
                    <TableHead
                      key={columna.clave}
                      className={cn(
                        CLASES_CELDA_POR_NIVEL[columna.nivel ?? 'importante'],
                        columna.alinear === 'derecha' && 'text-right',
                      )}
                    >
                      {columna.encabezado}
                    </TableHead>
                  ))}
                  {accionesFila ? (
                    <TableHead className="w-12">
                      <span className="sr-only">{t('listado.acciones')}</span>
                    </TableHead>
                  ) : null}
                </TableRow>
              </TableHeader>
              <TableBody>
                <AnimatePresence initial={false}>
                  {visibles.map((fila) => (
                    <FilaListado
                      key={obtenerId(fila)}
                      fila={fila}
                      columnas={columnas}
                      accionesFila={accionesFila}
                      alSeleccionar={alSeleccionar}
                      nombreFila={nombreFila}
                    />
                  ))}
                </AnimatePresence>
              </TableBody>
            </Table>
          </LayoutGroup>
        )}
      </TableCard>
    </div>
  )
}

interface FilaListadoProps<Fila> {
  fila: Fila
  columnas: readonly ColumnaMaqueta<Fila>[]
  accionesFila?: (fila: Fila) => ReactNode
  alSeleccionar?: (fila: Fila) => void
  nombreFila?: (fila: Fila) => string
}

function FilaListado<Fila>({
  fila,
  columnas,
  accionesFila,
  alSeleccionar,
  nombreFila,
}: FilaListadoProps<Fila>) {
  const { t } = useTranslation('patrones')
  return (
    <AnimatedTableRow data-interactiva="" className={cn(alSeleccionar && 'relative cursor-pointer')}>
      {columnas.map((columna, indice) => (
        <TableCell
          key={columna.clave}
          className={cn(
            CLASES_CELDA_POR_NIVEL[columna.nivel ?? 'importante'],
            columna.alinear === 'derecha' && 'cifras text-right',
          )}
        >
          {alSeleccionar && indice === 0 ? (
            <button
              type="button"
              onClick={() => alSeleccionar(fila)}
              aria-label={nombreFila ? t('listado.verDetalleDe', { nombre: nombreFila(fila) }) : undefined}
              className="block w-full min-w-0 text-left outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-marca"
            >
              {columna.celda(fila)}
            </button>
          ) : (
            columna.celda(fila)
          )}
        </TableCell>
      ))}
      {accionesFila ? <TableCell className="w-12 text-right">{accionesFila(fila)}</TableCell> : null}
    </AnimatedTableRow>
  )
}

/**
 * Dos líneas en una celda: el dato principal y, debajo, uno que lo distingue. Un nombre largo baja de renglón en
 * vez de ensanchar la columna (y obligar a la tabla a desplazarse a lo ancho) o de cortarse. Con `completa`, la
 * segunda línea tampoco se corta: aprovecha el ancho de una tabla grande y, si no cabe, también baja de renglón.
 */
export function CeldaDoble({
  principal,
  secundario,
  completa = false,
}: {
  principal: ReactNode
  secundario?: ReactNode
  completa?: boolean
}) {
  return (
    <div className={cn('flex max-w-60 min-w-0 flex-col', completa && '@[52rem]:max-w-md')}>
      <span className="font-medium text-texto">{principal}</span>
      {secundario ? (
        <span className={cn('text-xs text-texto-tenue', !completa && 'truncate')}>{secundario}</span>
      ) : null}
    </div>
  )
}
