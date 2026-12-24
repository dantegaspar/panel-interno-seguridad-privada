import { Link } from '@tanstack/react-router'
import { useEffect, type ReactNode } from 'react'

import { useReportesEquipo } from '@/entities/equipo/hooks/use-equipo'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/utils/format'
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

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'identidad', nivel: 'principal' },
  { forma: 'texto', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'texto', nivel: 'opcional' },
]

interface SeccionReportesProps {
  pagina: number
  alCambiarPagina: (pagina: number, replace?: boolean) => void
}

/** Pestaña «Reportes de falla» abiertos en todos los fraccionamientos. */
export function SeccionReportes({ pagina, alCambiarPagina }: SeccionReportesProps) {
  const { t } = useTranslation('inventario')
  const consulta = useReportesEquipo(pagina)
  const totalPaginas =
    consulta.data && !consulta.isError && consulta.data.total > 0
      ? calcularTotalPaginas(consulta.data.total, consulta.data.porPagina)
      : null
  const paginaFueraDeRango = totalPaginas !== null && !consulta.isPlaceholderData && pagina > totalPaginas

  useEffect(() => {
    if (!paginaFueraDeRango || totalPaginas === null) return
    alCambiarPagina(totalPaginas, true)
  }, [paginaFueraDeRango, totalPaginas, alCambiarPagina])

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
        <EstadoVacio
          titulo={t('listaReportes.vaciaTitulo')}
          descripcion={t('listaReportes.vaciaDescripcion')}
        />
      )
    }
    if (paginaFueraDeRango || consulta.data.reportes.length === 0) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
    }

    const { reportes, porPagina, total } = consulta.data
    return (
      <div className="@container flex flex-col gap-4">
        <TableCard className="relative">
          {consulta.isFetching ? <BarraProgreso /> : null}
          <Table className="text-tabla">
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-48">{t('columnas.fraccionamiento')}</TableHead>
                <TableHead>{t('columnas.motivo')}</TableHead>
                <TableHead className="hidden @[52rem]:table-cell">{t('columnas.detalle')}</TableHead>
                <TableHead className="hidden @[72rem]:table-cell">{t('columnas.reportadoEn')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {reportes.map((reporte) => (
                <TableRow key={reporte.id}>
                  <TableCell className="min-w-48">
                    <CeldaDoble
                      principal={
                        <Link
                          to="/fraccionamientos/$fraccionamientoId"
                          params={{ fraccionamientoId: reporte.fraccionamientoId }}
                          className="text-marca-texto underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-marca"
                        >
                          {reporte.nombreFraccionamiento}
                        </Link>
                      }
                      secundario={reporte.nombreCaseta ?? t('sinCaseta')}
                    />
                  </TableCell>
                  <TableCell>{t(`motivosReporte.${reporte.motivo}`)}</TableCell>
                  <TableCell className="hidden max-w-md whitespace-normal @[52rem]:table-cell">
                    {reporte.texto}
                  </TableCell>
                  <TableCell className="hidden @[72rem]:table-cell">
                    {formatDateTime(reporte.creadoEn)}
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
      descripcion={consulta.data ? t('resumen.reportes', { count: consulta.data.total }) : undefined}
    >
      {renderContenido()}
    </LienzoSeccion>
  )
}
