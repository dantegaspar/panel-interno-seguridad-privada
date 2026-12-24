import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { Plus } from 'lucide-react'
import { useCallback, useMemo, useState, type ReactNode } from 'react'

import { esEstadoEquipo, esTipoEquipo, esUuid } from '@/entities/equipo/types'
import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { puedeVerSeccion } from '@/entities/sesion/secciones'
import type { Papel } from '@/entities/sesion/types'
import { useTranslation } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { EstadoSinPermiso } from '@/components/patterns/estados'
import { Lienzo } from '@/components/patterns/lienzo'

import type { FiltrosUrlEquipos } from '../components/filtros-equipo'
import { SeccionAtencion } from '../components/seccion-atencion'
import { SeccionEquipos } from '../components/seccion-equipos'
import { SeccionLotes } from '../components/seccion-lotes'
import { SeccionReportes } from '../components/seccion-reportes'

type SeccionInventario = 'equipos' | 'lotes' | 'atencion' | 'reportes'

const ruta = getRouteApi('/_privado/inventario')

function calcularPermisos(papeles: readonly Papel[]) {
  const puedeVerEquipos = puedeVerSeccion(papeles, 'inventario')
  const puedeGestionar = papeles.includes('direccion') || papeles.includes('tecnico')
  const puedeVerOperacion = puedeGestionar || papeles.includes('soporte')
  const pestanas: SeccionInventario[] = []
  if (puedeVerEquipos) pestanas.push('equipos')
  if (puedeGestionar) pestanas.push('lotes')
  if (puedeVerOperacion) pestanas.push('atencion', 'reportes')
  return {
    puedeGestionar,
    puedeVerFraccionamientos: puedeVerSeccion(papeles, 'fraccionamientos'),
    pestanas,
  }
}

function construirSearchEquipos(filtros: FiltrosUrlEquipos) {
  return {
    ...(filtros.tipo ? { tipo: filtros.tipo } : {}),
    ...(filtros.estado ? { estado: filtros.estado } : {}),
    ...(filtros.numeroSerie ? { numeroSerie: filtros.numeroSerie } : {}),
    ...(filtros.fraccionamientoId ? { fraccionamientoId: filtros.fraccionamientoId } : {}),
    ...(filtros.incluirVendidos ? { incluirVendidos: true } : {}),
  }
}

function limpiarFiltrosUrl(search: ReturnType<typeof ruta.useSearch>): FiltrosUrlEquipos {
  return {
    tipo: esTipoEquipo(search.tipo) ? search.tipo : undefined,
    estado: esEstadoEquipo(search.estado) ? search.estado : undefined,
    numeroSerie: search.numeroSerie?.trim() || undefined,
    fraccionamientoId: esUuid(search.fraccionamientoId) ? search.fraccionamientoId : undefined,
    incluirVendidos: search.incluirVendidos === true ? true : undefined,
  }
}

/** Inventario de equipo: equipos, lotes de tags, estado por atender y reportes de falla abiertos. */
export function PaginaInventario() {
  const { t } = useTranslation(['inventario', 'navegacion'])
  const search = ruta.useSearch()
  const navigate = useNavigate()
  const { data: sesion } = useSesion()
  const { puedeGestionar, puedeVerFraccionamientos, pestanas } = useMemo(
    () => calcularPermisos(sesion?.papeles ?? []),
    [sesion?.papeles],
  )
  const [altaEquipoAbierta, setAltaEquipoAbierta] = useState(false)
  const [altaLoteAbierta, setAltaLoteAbierta] = useState(false)

  const seccionActiva: SeccionInventario = search.seccion ?? 'equipos'
  const pagina = search.pagina ?? 1
  const tienePermisoSeccion = pestanas.includes(seccionActiva)
  const filtrosEquipos = useMemo(() => limpiarFiltrosUrl(search), [search])

  const cambiarSeccion = useCallback(
    (nuevaSeccion: string) => {
      const seccion = nuevaSeccion as SeccionInventario
      void navigate({ to: '/inventario', search: seccion === 'equipos' ? {} : { seccion } })
    },
    [navigate],
  )

  const cambiarPagina = useCallback(
    (nuevaPagina: number, replace = false) => {
      const baseSeccion = seccionActiva === 'equipos' ? {} : { seccion: seccionActiva }
      const baseFiltros = seccionActiva === 'equipos' ? construirSearchEquipos(filtrosEquipos) : {}
      void navigate({
        to: '/inventario',
        search: { ...baseSeccion, ...baseFiltros, ...(nuevaPagina > 1 ? { pagina: nuevaPagina } : {}) },
        replace,
      })
    },
    [navigate, seccionActiva, filtrosEquipos],
  )

  const cambiarFiltros = useCallback(
    (cambios: Partial<FiltrosUrlEquipos>) => {
      void navigate({ to: '/inventario', search: construirSearchEquipos({ ...filtrosEquipos, ...cambios }) })
    },
    [navigate, filtrosEquipos],
  )

  const limpiarFiltros = useCallback(() => {
    void navigate({ to: '/inventario', search: {} })
  }, [navigate])

  const accionPrincipal: ReactNode =
    tienePermisoSeccion && puedeGestionar && (seccionActiva === 'equipos' || seccionActiva === 'lotes') ? (
      <Button
        onClick={() => (seccionActiva === 'equipos' ? setAltaEquipoAbierta(true) : setAltaLoteAbierta(true))}
      >
        <Plus aria-hidden />
        {t(seccionActiva === 'equipos' ? 'acciones.registrarEquipo' : 'acciones.registrarLote')}
      </Button>
    ) : null

  return (
    <div className="flex flex-col gap-8">
      <EncabezadoPagina titulo={t('navegacion:secciones.inventario')} acciones={accionPrincipal} />
      <Lienzo className="gap-6">
        {pestanas.length > 0 ? (
          <Tabs value={seccionActiva} onValueChange={cambiarSeccion} className="flex flex-col gap-6">
            <div className="overflow-x-auto pb-1">
              <TabsList aria-label={t('pestanas.etiqueta')}>
                {pestanas.map((pestana) => (
                  <TabsTrigger key={pestana} value={pestana}>
                    {t(`pestanas.${pestana}`)}
                  </TabsTrigger>
                ))}
              </TabsList>
            </div>
            {tienePermisoSeccion ? (
              <TabsContent value={seccionActiva} className="mt-0">
                <ContenidoSeccion
                  seccion={seccionActiva}
                  pagina={pagina}
                  filtros={filtrosEquipos}
                  puedeGestionar={puedeGestionar}
                  puedeVerFraccionamientos={puedeVerFraccionamientos}
                  altaEquipoAbierta={altaEquipoAbierta}
                  altaLoteAbierta={altaLoteAbierta}
                  alCerrarAltaEquipo={() => setAltaEquipoAbierta(false)}
                  alCerrarAltaLote={() => setAltaLoteAbierta(false)}
                  alCambiarPagina={cambiarPagina}
                  alCambiarFiltros={cambiarFiltros}
                  alLimpiarFiltros={limpiarFiltros}
                />
              </TabsContent>
            ) : (
              <EstadoSinPermiso />
            )}
          </Tabs>
        ) : (
          <EstadoSinPermiso />
        )}
      </Lienzo>
    </div>
  )
}

function ContenidoSeccion(props: {
  seccion: SeccionInventario
  pagina: number
  filtros: FiltrosUrlEquipos
  puedeGestionar: boolean
  puedeVerFraccionamientos: boolean
  altaEquipoAbierta: boolean
  altaLoteAbierta: boolean
  alCerrarAltaEquipo: () => void
  alCerrarAltaLote: () => void
  alCambiarPagina: (pagina: number, replace?: boolean) => void
  alCambiarFiltros: (cambios: Partial<FiltrosUrlEquipos>) => void
  alLimpiarFiltros: () => void
}) {
  if (props.seccion === 'equipos') {
    return (
      <SeccionEquipos
        pagina={props.pagina}
        filtros={props.filtros}
        puedeGestionar={props.puedeGestionar}
        puedeVerFraccionamientos={props.puedeVerFraccionamientos}
        altaAbierta={props.altaEquipoAbierta}
        alCerrarAlta={props.alCerrarAltaEquipo}
        alCambiarPagina={props.alCambiarPagina}
        alCambiarFiltros={props.alCambiarFiltros}
        alLimpiarFiltros={props.alLimpiarFiltros}
      />
    )
  }
  if (props.seccion === 'lotes') {
    return (
      <SeccionLotes
        pagina={props.pagina}
        puedeVerFraccionamientos={props.puedeVerFraccionamientos}
        altaAbierta={props.altaLoteAbierta}
        alCerrarAlta={props.alCerrarAltaLote}
        alCambiarPagina={props.alCambiarPagina}
      />
    )
  }
  if (props.seccion === 'atencion') {
    return <SeccionAtencion pagina={props.pagina} alCambiarPagina={props.alCambiarPagina} />
  }
  return <SeccionReportes pagina={props.pagina} alCambiarPagina={props.alCambiarPagina} />
}
