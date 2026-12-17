import { Search } from 'lucide-react'
import { useId, useMemo, useState, type ReactNode } from 'react'

import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'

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
  titulo?: ReactNode
  columnas: readonly ColumnaMaqueta<Fila>[]
  filas: readonly Fila[]
  obtenerId: (fila: Fila) => string
  /** El texto en el que busca el cuadro de búsqueda; sin él, no hay cuadro. */
  textoBusqueda?: (fila: Fila) => string
  /** Filtros o botones a la derecha del buscador. */
  herramientas?: ReactNode
  className?: string
}

function normalizar(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

/**
 * Lista de las pantallas maquetadas: buscador, tabla y estado vacío. Filtra en el navegador; al conectar con el
 * API se cambia por la tabla con paginación del servidor.
 */
export function ListadoMaqueta<Fila>({
  titulo,
  columnas,
  filas,
  obtenerId,
  textoBusqueda,
  herramientas,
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
    <Card className={cn('@container overflow-hidden', className)}>
      {titulo || textoBusqueda || herramientas ? (
        <div className="flex flex-wrap items-center gap-3 border-b border-borde p-4">
          {titulo ? <h2 className="mr-auto text-base font-semibold">{titulo}</h2> : null}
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
          {herramientas ? <div className="flex flex-wrap items-center gap-2">{herramientas}</div> : null}
        </div>
      ) : null}
      {visibles.length === 0 ? (
        <EstadoVacio titulo={t('listado.sinResultados')} className="m-4" />
      ) : (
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
            </TableRow>
          </TableHeader>
          <TableBody>
            {visibles.map((fila) => (
              <TableRow key={obtenerId(fila)} data-interactiva="">
                {columnas.map((columna) => (
                  <TableCell
                    key={columna.clave}
                    className={cn(
                      CLASES_CELDA_POR_NIVEL[columna.nivel ?? 'importante'],
                      columna.alinear === 'derecha' && 'cifras text-right',
                    )}
                  >
                    {columna.celda(fila)}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Card>
  )
}

/** Dos líneas en una celda: el dato principal y, debajo, uno que lo distingue. */
export function CeldaDoble({ principal, secundario }: { principal: ReactNode; secundario?: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col">
      <span className="truncate font-medium text-texto">{principal}</span>
      {secundario ? <span className="truncate text-xs text-texto-tenue">{secundario}</span> : null}
    </div>
  )
}
