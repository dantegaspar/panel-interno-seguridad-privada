import { useEffect, useMemo, useState, type ReactNode } from 'react'

import { useListaEquipos } from '@/entities/equipo/hooks/use-equipo'
import { movimientosPermitidos, type Equipo } from '@/entities/equipo/types'
import { useOpcionesFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatCurrency, formatDate } from '@/utils/format'
import { Button } from '@/components/ui/button'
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
import { DialogoAsignarEquipo } from './dialogo-movimiento-equipo'
import { FiltrosEquipos, type FiltrosUrlEquipos } from './filtros-equipo'

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'identidad', nivel: 'principal' },
  { forma: 'texto', nivel: 'importante' },
  { forma: 'chip', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'cifra', nivel: 'opcional' },
]

const COLUMNAS_ESQUELETO_GESTION: ColumnaEsqueleto[] = [
  ...COLUMNAS_ESQUELETO,
  { forma: 'accion', nivel: 'principal' },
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
  const [equipoPorAsignar, setEquipoPorAsignar] = useState<Equipo | null>(null)
  const columnasEsqueleto = puedeGestionar ? COLUMNAS_ESQUELETO_GESTION : COLUMNAS_ESQUELETO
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
      return <EstadoCargandoTabla columnas={columnasEsqueleto} paginacion />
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
      return <EstadoCargandoTabla columnas={columnasEsqueleto} paginacion />
    }

    const { equipos, porPagina, total } = consulta.data
    return (
      <div className="@container flex flex-col gap-4">
        <TablaEquipos
          equipos={equipos}
          actualizando={consulta.isFetching}
          puedeGestionar={puedeGestionar}
          nombresFraccionamientos={nombresFraccionamientos}
          alSeleccionar={setSeleccionadoId}
          alAsignar={setEquipoPorAsignar}
        />
        <Paginacion
          datos={{ pagina: consulta.data.pagina, porPagina, total }}
          alCambiarPagina={(nueva) => alCambiarPagina(nueva)}
        />
      </div>
    )
  }

  function asignarEquipoRecienRegistrado(equipo: Equipo) {
    alCerrarAlta()
    setEquipoPorAsignar(equipo)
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
      <DialogoAltaEquipo
        abierto={altaAbierta}
        alCerrar={alCerrarAlta}
        alAsignarEquipo={asignarEquipoRecienRegistrado}
      />
      {equipoPorAsignar ? (
        <DialogoAsignarEquipo
          key={equipoPorAsignar.id}
          equipo={equipoPorAsignar}
          abierto
          alCerrar={() => setEquipoPorAsignar(null)}
        />
      ) : null}
    </LienzoSeccion>
  )
}

interface TablaEquiposProps {
  equipos: readonly Equipo[]
  actualizando: boolean
  puedeGestionar: boolean
  nombresFraccionamientos: ReadonlyMap<string, string>
  alSeleccionar: (equipoId: string) => void
  alAsignar: (equipo: Equipo) => void
}

function TablaEquipos({
  equipos,
  actualizando,
  puedeGestionar,
  nombresFraccionamientos,
  alSeleccionar,
  alAsignar,
}: TablaEquiposProps) {
  const { t } = useTranslation(['inventario', 'patrones'])
  return (
    <TableCard className="relative">
      {actualizando ? <BarraProgreso /> : null}
      <Table className="text-tabla">
        <TableHeader>
          <TableRow>
            <TableHead className="min-w-36 @[36rem]:min-w-48">{t('columnas.equipo')}</TableHead>
            <TableHead className="hidden @[36rem]:table-cell">{t('columnas.serie')}</TableHead>
            <TableHead>{t('columnas.estado')}</TableHead>
            <TableHead className="hidden @[52rem]:table-cell">{t('columnas.modalidad')}</TableHead>
            <TableHead className="hidden @[52rem]:table-cell">{t('columnas.ubicacion')}</TableHead>
            <TableHead className="hidden text-right @[72rem]:table-cell">{t('columnas.costo')}</TableHead>
            {puedeGestionar ? (
              <TableHead className="text-right">
                <span className="sr-only">{t('patrones:listado.acciones')}</span>
              </TableHead>
            ) : null}
          </TableRow>
        </TableHeader>
        <TableBody>
          {equipos.map((equipo) => (
            <FilaEquipo
              key={equipo.id}
              equipo={equipo}
              puedeGestionar={puedeGestionar}
              nombresFraccionamientos={nombresFraccionamientos}
              alSeleccionar={alSeleccionar}
              alAsignar={alAsignar}
            />
          ))}
        </TableBody>
      </Table>
    </TableCard>
  )
}

interface FilaEquipoProps {
  equipo: Equipo
  puedeGestionar: boolean
  nombresFraccionamientos: ReadonlyMap<string, string>
  alSeleccionar: (equipoId: string) => void
  alAsignar: (equipo: Equipo) => void
}

function FilaEquipo({
  equipo,
  puedeGestionar,
  nombresFraccionamientos,
  alSeleccionar,
  alAsignar,
}: FilaEquipoProps) {
  const { t } = useTranslation('inventario')
  const ubicacion = equipo.asignacion
    ? (nombresFraccionamientos.get(equipo.asignacion.fraccionamientoId) ??
      equipo.asignacion.fraccionamientoId)
    : t('sinAsignar')
  const puedeAsignar = puedeGestionar && movimientosPermitidos(equipo.estado).asignar

  return (
    <TableRow data-interactiva="" className="relative cursor-pointer">
      <TableCell className="min-w-36 @[36rem]:min-w-48">
        <button
          type="button"
          onClick={() => alSeleccionar(equipo.id)}
          className="block w-full min-w-0 text-left outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-marca"
        >
          <CeldaDoble principal={t(`tipo.${equipo.tipo}`)} secundario={equipo.modelo} />
          {/* En el teléfono la serie va aquí: así el estado y «Asignar» se ven sin recorrer la tabla. */}
          <span className="block font-mono text-xs text-texto-tenue @[36rem]:hidden">
            {equipo.numeroSerie}
          </span>
        </button>
      </TableCell>
      <TableCell className="hidden @[36rem]:table-cell">
        <span className="font-mono text-xs">{equipo.numeroSerie}</span>
      </TableCell>
      <TableCell>
        <ChipEstado tono={TONO_ESTADO_EQUIPO[equipo.estado]}>{t(`estado.${equipo.estado}`)}</ChipEstado>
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
      {puedeGestionar ? (
        // Por encima del área clicable (after:inset-0) del renglón para no abrir el detalle.
        <TableCell className="relative z-10 text-right">
          {puedeAsignar ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              aria-label={t('acciones.asignarEquipo', { serie: equipo.numeroSerie })}
              onClick={(evento) => {
                evento.stopPropagation()
                alAsignar(equipo)
              }}
            >
              {t('acciones.asignar')}
            </Button>
          ) : null}
        </TableCell>
      ) : null}
    </TableRow>
  )
}
