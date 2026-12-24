import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { useOpcionesFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useListaOrdenesServicio } from '@/entities/orden-servicio/hooks/use-orden-servicio'
import {
  esEstadoOrdenServicio,
  esTipoOrdenServicio,
  esUuidOrden,
  type OrdenServicio,
} from '@/entities/orden-servicio/types'
import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { puedeVerSeccion } from '@/entities/sesion/secciones'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/utils/format'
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
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import {
  BarraProgreso,
  EstadoCargandoTabla,
  EstadoError,
  EstadoSinPermiso,
  EstadoVacio,
  type ColumnaEsqueleto,
} from '@/components/patterns/estados'
import { Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'
import { calcularTotalPaginas, Paginacion } from '@/components/patterns/paginacion'

import { DetalleOrden } from '../components/detalle-orden'
import { DialogoAbrirOrden } from '../components/dialogo-abrir-orden'
import { FiltrosOrdenes, type FiltrosUrlOrdenes } from '../components/filtros-ordenes'
import { mapaNombresFraccionamientos, TONO_ESTADO_ORDEN } from '../utils/presentacion'

const ruta = getRouteApi('/_privado/ordenes')

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'texto', nivel: 'principal' },
  { forma: 'texto', nivel: 'importante' },
  { forma: 'cifra', nivel: 'secundaria' },
  { forma: 'chip', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
]

function construirSearchOrdenes(filtros: FiltrosUrlOrdenes, pagina = 1) {
  return {
    ...(pagina > 1 ? { pagina } : {}),
    ...(filtros.fraccionamientoId ? { fraccionamientoId: filtros.fraccionamientoId } : {}),
    ...(filtros.tipo ? { tipo: filtros.tipo } : {}),
    ...(filtros.estado ? { estado: filtros.estado } : {}),
  }
}

function limpiarFiltrosUrl(search: ReturnType<typeof ruta.useSearch>): FiltrosUrlOrdenes {
  return {
    fraccionamientoId: esUuidOrden(search.fraccionamientoId) ? search.fraccionamientoId : undefined,
    tipo: esTipoOrdenServicio(search.tipo) ? search.tipo : undefined,
    estado: esEstadoOrdenServicio(search.estado) ? search.estado : undefined,
  }
}

function calcularTotalPaginasConsulta(consulta: ReturnType<typeof useListaOrdenesServicio>): number | null {
  if (!consulta.data || consulta.isError || consulta.data.total <= 0) return null
  return calcularTotalPaginas(consulta.data.total, consulta.data.porPagina)
}

/** Órdenes de servicio de todos los fraccionamientos (Técnico y Dirección). */
export function PaginaOrdenes() {
  const { t } = useTranslation(['ordenes', 'navegacion'])
  const search = ruta.useSearch()
  const navigate = useNavigate()
  const { data: sesion } = useSesion()
  const puedeVer = puedeVerSeccion(sesion?.papeles ?? [], 'ordenes')

  const pagina = search.pagina ?? 1
  const filtros = useMemo(() => limpiarFiltrosUrl(search), [search])
  const [abrirOrdenAbierto, setAbrirOrdenAbierto] = useState(false)
  const [ordenSeleccionada, setOrdenSeleccionada] = useState<OrdenServicio | null>(null)

  const fraccionamientos = useOpcionesFraccionamientos({ enabled: puedeVer })
  const nombresFraccionamientos = useMemo(
    () => mapaNombresFraccionamientos(fraccionamientos.data),
    [fraccionamientos.data],
  )
  const consulta = useListaOrdenesServicio({ pagina, ...filtros }, { enabled: puedeVer })

  const totalPaginas = calcularTotalPaginasConsulta(consulta)
  const paginaFueraDeRango = totalPaginas !== null && !consulta.isPlaceholderData && pagina > totalPaginas

  useEffect(() => {
    if (!paginaFueraDeRango || totalPaginas === null) return
    void navigate({
      to: '/ordenes',
      search: construirSearchOrdenes(filtros, totalPaginas),
      replace: true,
    })
  }, [paginaFueraDeRango, totalPaginas, filtros, navigate])

  const cambiarPagina = useCallback(
    (nuevaPagina: number) => {
      void navigate({
        to: '/ordenes',
        search: construirSearchOrdenes(filtros, nuevaPagina),
      })
    },
    [filtros, navigate],
  )

  const cambiarFiltros = useCallback(
    (cambios: Partial<FiltrosUrlOrdenes>) => {
      void navigate({
        to: '/ordenes',
        search: construirSearchOrdenes({ ...filtros, ...cambios }),
      })
    },
    [filtros, navigate],
  )

  const limpiarFiltros = useCallback(() => {
    void navigate({ to: '/ordenes', search: {} })
  }, [navigate])

  const hayFiltros = Boolean(filtros.fraccionamientoId || filtros.tipo || filtros.estado)

  function nombreFraccionamiento(fraccionamientoId: string): string {
    return nombresFraccionamientos.get(fraccionamientoId) ?? t('fraccionamientoDesconocido')
  }

  if (!puedeVer) {
    return (
      <div className="flex flex-col gap-8">
        <EncabezadoPagina titulo={t('navegacion:secciones.ordenes')} />
        <Lienzo>
          <EstadoSinPermiso />
        </Lienzo>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <EncabezadoPagina
        titulo={t('navegacion:secciones.ordenes')}
        acciones={
          <Button onClick={() => setAbrirOrdenAbierto(true)}>
            <Plus aria-hidden />
            {t('acciones.abrir')}
          </Button>
        }
      />
      <Lienzo>
        <LienzoSeccion
          descripcion={consulta.data ? t('resumen.total', { count: consulta.data.total }) : undefined}
        >
          <FiltrosOrdenes
            filtros={filtros}
            fraccionamientos={fraccionamientos.data ?? []}
            consultaFraccionamientos={fraccionamientos}
            alCambiar={cambiarFiltros}
            alLimpiar={limpiarFiltros}
          />
          <ContenidoOrdenes
            consulta={consulta}
            hayFiltros={hayFiltros}
            paginaFueraDeRango={paginaFueraDeRango}
            nombreFraccionamiento={nombreFraccionamiento}
            alSeleccionar={setOrdenSeleccionada}
            alCambiarPagina={cambiarPagina}
          />
        </LienzoSeccion>
      </Lienzo>

      <DialogoAbrirOrden abierto={abrirOrdenAbierto} alCerrar={() => setAbrirOrdenAbierto(false)} />

      <DetalleOrden
        orden={ordenSeleccionada}
        nombreFraccionamiento={
          ordenSeleccionada ? nombreFraccionamiento(ordenSeleccionada.fraccionamientoId) : ''
        }
        alCerrar={() => setOrdenSeleccionada(null)}
        alActualizar={(actualizada) => setOrdenSeleccionada(actualizada)}
      />
    </div>
  )
}

function ContenidoOrdenes({
  consulta,
  hayFiltros,
  paginaFueraDeRango,
  nombreFraccionamiento,
  alSeleccionar,
  alCambiarPagina,
}: {
  consulta: ReturnType<typeof useListaOrdenesServicio>
  hayFiltros: boolean
  paginaFueraDeRango: boolean
  nombreFraccionamiento: (id: string) => string
  alSeleccionar: (orden: OrdenServicio) => void
  alCambiarPagina: (pagina: number) => void
}) {
  const { t } = useTranslation('ordenes')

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
        titulo={hayFiltros ? t('lista.sinResultadosTitulo') : t('lista.vaciaTitulo')}
        descripcion={hayFiltros ? t('lista.sinResultadosDescripcion') : t('lista.vaciaDescripcion')}
      />
    )
  }
  if (paginaFueraDeRango || consulta.data.ordenes.length === 0) {
    return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
  }

  const { ordenes, porPagina, total } = consulta.data
  return (
    <div className="@container flex flex-col gap-4">
      <TableCard className="relative">
        {consulta.isFetching ? <BarraProgreso /> : null}
        <Table className="text-tabla">
          <TableHeader>
            <TableRow>
              <TableHead>{t('columnas.tipo')}</TableHead>
              <TableHead>{t('columnas.fraccionamiento')}</TableHead>
              <TableHead className="hidden text-right @[52rem]:table-cell">{t('columnas.equipos')}</TableHead>
              <TableHead>{t('columnas.estado')}</TableHead>
              <TableHead className="hidden @[52rem]:table-cell">{t('columnas.abiertaEn')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {ordenes.map((orden) => {
              const tipoTexto = t(`tipo.${orden.tipo}`)
              return (
                <TableRow key={orden.id} data-interactiva="" className="relative cursor-pointer">
                  <TableCell className="font-medium text-texto">
                    <button
                      type="button"
                      onClick={() => alSeleccionar(orden)}
                      aria-label={t('ficha.verDetalle', { tipo: tipoTexto })}
                      className="block w-full min-w-0 text-left outline-none after:absolute after:inset-0 after:rounded-md focus-visible:after:ring-2 focus-visible:after:ring-marca"
                    >
                      {tipoTexto}
                    </button>
                  </TableCell>
                  <TableCell>{nombreFraccionamiento(orden.fraccionamientoId)}</TableCell>
                  <TableCell className="cifras hidden text-right @[52rem]:table-cell">
                    {orden.equipos.length}
                  </TableCell>
                  <TableCell>
                    <ChipEstado tono={TONO_ESTADO_ORDEN[orden.estado]}>
                      {t(`estado.${orden.estado}`)}
                    </ChipEstado>
                  </TableCell>
                  <TableCell className="hidden @[52rem]:table-cell">
                    {formatDateTime(orden.abiertaEn)}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableCard>
      <Paginacion
        datos={{ pagina: consulta.data.pagina, porPagina, total }}
        alCambiarPagina={alCambiarPagina}
      />
    </div>
  )
}
