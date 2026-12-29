import { getRouteApi, Link, useNavigate } from '@tanstack/react-router'
import { ArrowLeft } from 'lucide-react'
import { useCallback, type ReactNode } from 'react'

import { useFichaFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { puedeVerSeccion } from '@/entities/sesion/secciones'
import type { Papel } from '@/entities/sesion/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { ChipEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { EstadoCargandoDetalle, EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'
import { Lienzo } from '@/components/patterns/lienzo'

import { SeccionDatos } from '../components/seccion-datos'
import { SeccionEquipo } from '../components/seccion-equipo'
import { SeccionGuardias } from '../components/seccion-guardias'
import { SeccionInstalacion } from '../components/seccion-instalacion'

const ruta = getRouteApi('/_privado/fraccionamientos_/$fraccionamientoId')

function obtenerPermisosFraccionamiento(papeles: readonly Papel[]) {
  return {
    puedeVer: puedeVerSeccion(papeles, 'fraccionamientos'),
    esDireccion: papeles.includes('direccion'),
    puedeGestionarAdministradores: papeles.includes('direccion') || papeles.includes('operacion'),
    puedeReenviarEnlace:
      papeles.includes('direccion') || papeles.includes('operacion') || papeles.includes('soporte'),
    puedeCambiarContrato: papeles.includes('direccion') || papeles.includes('operacion'),
    puedeGestionarGuardiasPropios: papeles.includes('direccion') || papeles.includes('operacion'),
    puedeVerInstalacion: papeles.includes('tecnico') || papeles.includes('direccion'),
    puedeVerGuardias:
      papeles.includes('coordinacion_guardias') ||
      papeles.includes('soporte') ||
      papeles.includes('direccion'),
    puedeDesconectarEquipo: papeles.includes('tecnico') || papeles.includes('direccion'),
  }
}

/** Página de un fraccionamiento: datos, instalación, equipo y guardias. */
export function PaginaFraccionamiento() {
  const { t } = useTranslation('fraccionamientos')
  const { fraccionamientoId } = ruta.useParams()
  const { seccion, pagina } = ruta.useSearch()
  const seccionActual = seccion ?? 'datos'
  const paginaActual = pagina ?? 1
  const navigate = useNavigate()
  const { data: sesion } = useSesion()
  const permisos = obtenerPermisosFraccionamiento(sesion?.papeles ?? [])

  const consultaFicha = useFichaFraccionamiento(permisos.puedeVer ? fraccionamientoId : null)

  function cambiarSeccion(nueva: string) {
    if (nueva !== 'datos' && nueva !== 'instalacion' && nueva !== 'equipo' && nueva !== 'guardias') return
    void navigate({
      to: '/fraccionamientos/$fraccionamientoId',
      params: { fraccionamientoId },
      search: nueva === 'datos' ? {} : { seccion: nueva },
    })
  }

  const cambiarPaginaEquipo = useCallback(
    (nuevaPagina: number, reemplazar = false) => {
      void navigate({
        to: '/fraccionamientos/$fraccionamientoId',
        params: { fraccionamientoId },
        search: nuevaPagina > 1 ? { seccion: 'equipo', pagina: nuevaPagina } : { seccion: 'equipo' },
        replace: reemplazar,
      })
    },
    [navigate, fraccionamientoId],
  )

  const ficha = consultaFicha.data

  function renderContenido(): ReactNode {
    if (!permisos.puedeVer) return <EstadoSinPermiso />
    if (consultaFicha.isPending) return <EstadoCargandoDetalle />
    if (consultaFicha.isError) {
      if (isPermissionDenied(consultaFicha.error)) return <EstadoSinPermiso />
      return (
        <EstadoError error={consultaFicha.error} esFicha alReintentar={() => void consultaFicha.refetch()} />
      )
    }
    if (!ficha) return null

    return (
      <Tabs value={seccionActual} onValueChange={cambiarSeccion}>
        <TabsList aria-label={t('ficha.pestanasEtiqueta')}>
          <TabsTrigger value="datos">{t('ficha.pestanas.datos')}</TabsTrigger>
          {permisos.puedeVerInstalacion ? (
            <TabsTrigger value="instalacion">{t('ficha.pestanas.instalacion')}</TabsTrigger>
          ) : null}
          <TabsTrigger value="equipo">{t('ficha.pestanas.equipo')}</TabsTrigger>
          {permisos.puedeVerGuardias ? (
            <TabsTrigger value="guardias">{t('ficha.pestanas.guardias')}</TabsTrigger>
          ) : null}
        </TabsList>

        <TabsContent value="datos" className="mt-6">
          <SeccionDatos
            ficha={ficha}
            puedeGestionarAdministradores={permisos.puedeGestionarAdministradores}
            puedeReenviarEnlace={permisos.puedeReenviarEnlace}
            puedeCambiarContrato={permisos.puedeCambiarContrato}
            puedeGestionarGuardiasPropios={permisos.puedeGestionarGuardiasPropios}
            esDireccion={permisos.esDireccion}
          />
        </TabsContent>

        <TabsContent value="instalacion" className="mt-6">
          <SeccionInstalacion
            fraccionamientoId={fraccionamientoId}
            fraccionamientoActivo={ficha.fraccionamiento.estaActivo}
            puedeVer={permisos.puedeVerInstalacion}
          />
        </TabsContent>

        <TabsContent value="equipo" className="mt-6">
          <SeccionEquipo
            fraccionamientoId={fraccionamientoId}
            fraccionamientoActivo={ficha.fraccionamiento.estaActivo}
            puedeDesconectar={permisos.puedeDesconectarEquipo}
            pagina={paginaActual}
            alCambiarPagina={cambiarPaginaEquipo}
          />
        </TabsContent>

        <TabsContent value="guardias" className="mt-6">
          {permisos.puedeVerGuardias ? (
            <SeccionGuardias fraccionamientoId={fraccionamientoId} />
          ) : (
            <EstadoSinPermiso />
          )}
        </TabsContent>
      </Tabs>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <div>
          <Button variant="ghost" size="sm" asChild className="-ml-2 text-texto-suave">
            <Link to="/fraccionamientos">
              <ArrowLeft aria-hidden />
              {t('ficha.volverALista')}
            </Link>
          </Button>
        </div>
        <EncabezadoPagina
          titulo={ficha ? ficha.fraccionamiento.nombre : t('columnas.fraccionamiento')}
          extra={
            ficha ? (
              <ChipEstado tono={ficha.fraccionamiento.estaActivo ? 'exito' : 'neutro'}>
                {ficha.fraccionamiento.estaActivo ? t('estado.activo') : t('estado.baja')}
              </ChipEstado>
            ) : undefined
          }
        />
      </div>

      <Lienzo>{renderContenido()}</Lienzo>
    </div>
  )
}
