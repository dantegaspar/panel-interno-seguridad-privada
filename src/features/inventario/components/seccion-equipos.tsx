import { useEffect, useMemo, useState, type ReactNode } from 'react'

import { useListaEquipos } from '@/entities/equipo/hooks/use-equipo'
import { useOpcionesFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatCurrency, formatDate } from '@/utils/format'
import {
  Table,
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ChipEstado } from '@/components/patterns/chip-estado'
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

import { mapaNombresFraccionamientos, TONO_ESTADO_EQUIPO } from '../utils/presentacion'
import { DetalleEquipo } from './detalle-equipo'
import { DialogoAltaEquipo } from './dialogo-alta-equipo'
import { FiltrosEquipos, type FiltrosUrlEquipos } from './filtros-equipo'

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'identidad', nivel: 'principal' },
  { forma: 'texto', nivel: 'importante' },
  { forma: 'chip', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'cifra', nivel: 'opcional' },
]

interface SeccionEquiposProps {
  pagina: number
  filtros: FiltrosUrlEquipos
  puedeGestionar: boolean
  puedeVerFraccionamientos: boolean
  altaAbierta: boolean
  alCerrarAlta: () => void
  alCambiarPagina: (pagina: number, replace?: boolean) => void
  alCambiarFiltros: (cambios: Partial<FiltrosUrlEquipos>) => void
  alLimpiarFiltros: () => void
}

/** Pestaña principal de inventario: listado filtrable de equipos y ficha lateral con movimientos. */
export function SeccionEquipos({
  pagina,
  filtros,
  puedeGestionar,
  puedeVerFraccionamientos,
  altaAbierta,
  alCerrarAlta,
  alCambiarPagina,
  alCambiarFiltros,
  alLimpiarFiltros,
}: SeccionEquiposProps) {
  const { t } = useTranslation('inventario')
  const [seleccionadoId, setSeleccionadoId] = useState<string | null>(null)
  const fraccionamientos = useOpcionesFraccionamientos({ enabled: puedeVerFraccionamientos })
  const nombresFraccionamientos = useMemo(
    () => mapaNombresFraccionamientos(fraccionamientos.data),
    [fraccionamientos.data],
  )
  const consulta = useListaEquipos({ pagina, ...filtros })
  const totalPaginas =
    consulta.data && !consulta.isError && consulta.data.total > 0
      ? calcularTotalPaginas(consulta.data.total, consulta.data.porPagina)
      : null
  const paginaFueraDeRango = totalPaginas !== null && !consulta.isPlaceholderData && pagina > totalPaginas

  useEffect(() => {
    if (!paginaFueraDeRango || totalPaginas === null) return
    alCambiarPagina(totalPaginas, true)
  }, [paginaFueraDeRango, totalPaginas, alCambiarPagina])

  const hayFiltros = Boolean(
    filtros.tipo ||
    filtros.estado ||
    filtros.numeroSerie ||
    filtros.fraccionamientoId ||
    filtros.incluirVendidos,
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
        <EstadoVacio
          titulo={hayFiltros ? t('listaEquipos.sinResultadosTitulo') : t('listaEquipos.vaciaTitulo')}
          descripcion={
            hayFiltros ? t('listaEquipos.sinResultadosDescripcion') : t('listaEquipos.vaciaDescripcion')
          }
        />
      )
    }
    if (paginaFueraDeRango || consulta.data.equipos.length === 0) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
    }

    const { equipos, porPagina, total } = consulta.data
    return (
      <div className="@container flex flex-col gap-4">
        <TableCard className="relative">
          {consulta.isFetching ? <BarraProgreso /> : null}
          <Table className="text-tabla">
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-48">{t('columnas.equipo')}</TableHead>
                <TableHead>{t('columnas.serie')}</TableHead>
                <TableHead>{t('columnas.estado')}</TableHead>
                <TableHead className="hidden @[52rem]:table-cell">{t('columnas.modalidad')}</TableHead>
                <TableHead className="hidden @[52rem]:table-cell">{t('columnas.ubicacion')}</TableHead>
                <TableHead className="hidden text-right @[72rem]:table-cell">{t('columnas.costo')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {equipos.map((equipo) => {
                const ubicacion = equipo.asignacion
                  ? (nombresFraccionamientos.get(equipo.asignacion.fraccionamientoId) ??
                    equipo.asignacion.fraccionamientoId)
                  : t('sinAsignar')
                return (
                  <TableRow key={equipo.id} data-interactiva="" className="relative cursor-pointer">
                    <TableCell className="min-w-48">
                      <button
                        type="button"
                        onClick={() => setSeleccionadoId(equipo.id)}
                        className="block w-full min-w-0 text-left outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-marca"
                      >
                        <CeldaDoble principal={t(`tipo.${equipo.tipo}`)} secundario={equipo.modelo} />
                      </button>
                    </TableCell>
                    <TableCell>
                      <span className="font-mono text-xs">{equipo.numeroSerie}</span>
                    </TableCell>
                    <TableCell>
                      <ChipEstado tono={TONO_ESTADO_EQUIPO[equipo.estado]}>
                        {t(`estado.${equipo.estado}`)}
                      </ChipEstado>
                    </TableCell>
                    <TableCell className="hidden @[52rem]:table-cell">
                      {equipo.asignacion ? t(`modalidad.${equipo.asignacion.modalidad}`) : t('sinModalidad')}
                    </TableCell>
                    <TableCell className="hidden @[52rem]:table-cell">
                      <CeldaDoble
                        principal={ubicacion}
                        secundario={equipo.asignacion ? formatDate(equipo.asignacion.fecha) : undefined}
                      />
                    </TableCell>
                    <TableCell className="cifras hidden text-right @[72rem]:table-cell">
                      {formatCurrency(equipo.costoEnCentavos / 100)}
                    </TableCell>
                  </TableRow>
                )
              })}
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
      descripcion={consulta.data ? t('resumen.equipos', { count: consulta.data.total }) : undefined}
    >
      <FiltrosEquipos
        filtros={filtros}
        fraccionamientos={fraccionamientos.data ?? []}
        alCambiar={alCambiarFiltros}
        alLimpiar={alLimpiarFiltros}
      />
      {renderContenido()}
      <DetalleEquipo
        equipoId={seleccionadoId}
        puedeGestionar={puedeGestionar}
        nombresFraccionamientos={nombresFraccionamientos}
        alCerrar={() => setSeleccionadoId(null)}
      />
      <DialogoAltaEquipo abierto={altaAbierta} alCerrar={alCerrarAlta} />
    </LienzoSeccion>
  )
}
