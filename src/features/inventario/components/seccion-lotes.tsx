import { useEffect, useMemo, useState, type ReactNode } from 'react'

import { useListaLotesTags } from '@/entities/equipo/hooks/use-equipo'
import { useOpcionesFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime, formatNumber } from '@/utils/format'
import {
  Table,
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  BarraProgreso,
  EstadoCargandoTabla,
  EstadoError,
  EstadoSinPermiso,
  EstadoVacio,
  type ColumnaEsqueleto,
} from '@/components/patterns/estados'
import { LienzoSeccion } from '@/components/patterns/lienzo'
import { CeldaDoble } from '@/components/patterns/listado-maqueta'
import { calcularTotalPaginas, Paginacion } from '@/components/patterns/paginacion'

import { mapaNombresFraccionamientos } from '../utils/presentacion'
import { DetalleLoteTags } from './detalle-lote-tags'
import { DialogoAltaLoteTags } from './dialogo-lote-tags'

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'identidad', nivel: 'principal' },
  { forma: 'cifra', nivel: 'importante' },
  { forma: 'cifra', nivel: 'importante' },
  { forma: 'cifra', nivel: 'secundaria' },
  { forma: 'texto', nivel: 'opcional' },
]

interface SeccionLotesProps {
  pagina: number
  puedeVerFraccionamientos: boolean
  altaAbierta: boolean
  alCerrarAlta: () => void
  alCambiarPagina: (pagina: number, replace?: boolean) => void
}

/** Pestaña de lotes de tags (solo Técnico y Dirección). */
export function SeccionLotes({
  pagina,
  puedeVerFraccionamientos,
  altaAbierta,
  alCerrarAlta,
  alCambiarPagina,
}: SeccionLotesProps) {
  const { t } = useTranslation('inventario')
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null)
  const fraccionamientos = useOpcionesFraccionamientos({ enabled: puedeVerFraccionamientos })
  const nombresFraccionamientos = useMemo(
    () => mapaNombresFraccionamientos(fraccionamientos.data),
    [fraccionamientos.data],
  )
  const consulta = useListaLotesTags(pagina)
  const totalPaginas =
    consulta.data && !consulta.isError && consulta.data.total > 0
      ? calcularTotalPaginas(consulta.data.total, consulta.data.porPagina)
      : null
  const paginaFueraDeRango = totalPaginas !== null && !consulta.isPlaceholderData && pagina > totalPaginas

  useEffect(() => {
    if (!paginaFueraDeRango || totalPaginas === null) return
    alCambiarPagina(totalPaginas, true)
  }, [paginaFueraDeRango, totalPaginas, alCambiarPagina])

  const loteSeleccionado = useMemo(
    () => consulta.data?.lotes.find((item) => item.id === seleccionadoId) ?? null,
    [consulta.data, seleccionadoId],
  )

  function renderContenido(): ReactNode {
    if (consulta.isPending) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
    }
    if (consulta.isError) {
      if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
      return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
    }
    if (consulta.data.total === 0) {
      return (
        <EstadoVacio titulo={t('listaLotes.vaciaTitulo')} descripcion={t('listaLotes.vaciaDescripcion')} />
      )
    }
    if (paginaFueraDeRango || consulta.data.lotes.length === 0) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
    }

    const { lotes, porPagina, total } = consulta.data
    return (
      <div className="@container flex flex-col gap-4">
        <TableCard className="relative">
          {consulta.isFetching ? <BarraProgreso /> : null}
          <Table className="text-tabla">
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-48">{t('columnas.lote')}</TableHead>
                <TableHead className="text-right">{t('columnas.entregados')}</TableHead>
                <TableHead className="text-right">{t('columnas.disponibles')}</TableHead>
                <TableHead className="hidden text-right @[52rem]:table-cell">
                  {t('columnas.cantidad')}
                </TableHead>
                <TableHead className="hidden @[72rem]:table-cell">{t('columnas.alta')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {lotes.map((lote) => (
                <TableRow key={lote.id} data-interactiva="" className="relative cursor-pointer">
                  <TableCell className="min-w-48">
                    <button
                      type="button"
                      onClick={() => setSeleccionadoId(lote.id)}
                      className="block w-full min-w-0 text-left outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-marca"
                    >
                      <CeldaDoble principal={lote.proveedor} secundario={lote.tipoDeTag} />
                    </button>
                  </TableCell>
                  <TableCell className="cifras text-right">{formatNumber(lote.entregados)}</TableCell>
                  <TableCell className="cifras text-right font-medium">
                    {formatNumber(lote.disponibles)}
                  </TableCell>
                  <TableCell className="cifras hidden text-right @[52rem]:table-cell">
                    {formatNumber(lote.cantidad)}
                  </TableCell>
                  <TableCell className="hidden @[72rem]:table-cell">
                    {formatDateTime(lote.creadoEn)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
        <Paginacion
          datos={{ pagina: consulta.data.pagina, porPagina, total }}
          alCambiarPagina={(nueva) => alCambiarPagina(nueva)}
        />
      </div>
    )
  }

  return (
    <LienzoSeccion
      descripcion={consulta.data ? t('resumen.lotes', { count: consulta.data.total }) : undefined}
    >
      {renderContenido()}
      <DetalleLoteTags
        lote={loteSeleccionado}
        nombresFraccionamientos={nombresFraccionamientos}
        alCerrar={() => setSeleccionadoId(null)}
      />
      <DialogoAltaLoteTags abierto={altaAbierta} alCerrar={alCerrarAlta} />
    </LienzoSeccion>
  )
}
