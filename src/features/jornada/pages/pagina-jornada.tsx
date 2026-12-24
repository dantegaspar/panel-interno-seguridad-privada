import { getRouteApi, useNavigate } from '@tanstack/react-router'

import { anioActualEnCdmx } from '@/entities/jornada/utils/fechas-y-nombres'
import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { puedeVerSeccion } from '@/entities/sesion/secciones'
import { useTranslation } from '@/lib/i18n'
import { ACLARACIONES } from '@/mocks/pantallas/jornada'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { IconoDatosDePrueba } from '@/components/patterns/datos-de-prueba'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
import { EstadoSinPermiso } from '@/components/patterns/estados'

import { SeccionAclaraciones } from '../components/seccion-aclaraciones'
import { SeccionAsistencia } from '../components/seccion-asistencia'
import { SeccionLimites } from '../components/seccion-limites'

const ruta = getRouteApi('/_privado/jornada')

type SeccionJornada = 'asistencia' | 'aclaraciones' | 'limites'

/** Registro de jornada: asistencia real, aclaraciones (datos de prueba) y límites de jornada (solo Dirección). */
export function PaginaJornada() {
  const { t } = useTranslation(['jornada', 'navegacion'])
  const search = ruta.useSearch()
  const navigate = useNavigate()
  const { data: sesion } = useSesion()
  const papeles = sesion?.papeles ?? []
  const puedeVer = puedeVerSeccion(papeles, 'jornada')
  const esDireccion = papeles.includes('direccion')

  const seccion: SeccionJornada = search.seccion ?? 'asistencia'
  const anioPorOmision = anioActualEnCdmx()
  const anio = search.anio ?? anioPorOmision

  function cambiarSeccion(valor: string) {
    if (valor === 'aclaraciones') {
      void navigate({ to: '/jornada', search: { seccion: 'aclaraciones' } })
      return
    }
    if (valor === 'limites' && esDireccion) {
      void navigate({ to: '/jornada', search: { seccion: 'limites' } })
      return
    }
    void navigate({ to: '/jornada', search: {} })
  }

  return (
    <div className="flex flex-col gap-8">
      <EncabezadoPagina titulo={t('navegacion:secciones.jornada')} />

      {!puedeVer ? (
        <EstadoSinPermiso />
      ) : (
        <Tabs value={seccion} onValueChange={cambiarSeccion} className="flex flex-col gap-6">
          <TabsList aria-label={t('pestanas.etiqueta')}>
            <TabsTrigger value="asistencia">{t('pestanas.asistencia')}</TabsTrigger>
            <TabsTrigger value="aclaraciones">
              {t('pestanas.aclaraciones')}
              <span className="cifras rounded-full bg-marca-suave px-1.5 text-xs text-marca-texto">
                {ACLARACIONES.length}
              </span>
              <IconoDatosDePrueba />
            </TabsTrigger>
            {esDireccion ? <TabsTrigger value="limites">{t('pestanas.limites')}</TabsTrigger> : null}
          </TabsList>

          <TabsContent value="asistencia" className="mt-0">
            <SeccionAsistencia
              filtrosUrl={{
                fraccionamientoId: search.fraccionamientoId,
                desde: search.desde,
                hasta: search.hasta,
                pagina: search.pagina,
              }}
              papeles={papeles}
              alAplicarFiltros={(filtros) =>
                void navigate({
                  to: '/jornada',
                  search: {
                    fraccionamientoId: filtros.fraccionamientoId,
                    desde: filtros.desde,
                    hasta: filtros.hasta,
                  },
                })
              }
              alLimpiarFiltros={() => void navigate({ to: '/jornada', search: {} })}
              alCambiarPagina={(nuevaPagina) =>
                void navigate({
                  to: '/jornada',
                  search: {
                    fraccionamientoId: search.fraccionamientoId,
                    desde: search.desde,
                    hasta: search.hasta,
                    pagina: nuevaPagina > 1 ? nuevaPagina : undefined,
                  },
                })
              }
              alCorregirPagina={(ultima) =>
                void navigate({
                  to: '/jornada',
                  search: {
                    fraccionamientoId: search.fraccionamientoId,
                    desde: search.desde,
                    hasta: search.hasta,
                    pagina: ultima > 1 ? ultima : undefined,
                  },
                  replace: true,
                })
              }
            />
          </TabsContent>

          <TabsContent value="aclaraciones" className="mt-0">
            <SeccionAclaraciones />
          </TabsContent>

          {esDireccion ? (
            <TabsContent value="limites" className="mt-0">
              <SeccionLimites
                anio={anio}
                activa={seccion === 'limites'}
                alCambiarAnio={(nuevoAnio) =>
                  void navigate({
                    to: '/jornada',
                    search: {
                      seccion: 'limites',
                      anio: nuevoAnio === anioPorOmision ? undefined : nuevoAnio,
                    },
                  })
                }
              />
            </TabsContent>
          ) : null}
          {!esDireccion && seccion === 'limites' ? (
            <TabsContent value="limites" className="mt-0">
              <EstadoSinPermiso />
            </TabsContent>
          ) : null}
        </Tabs>
      )}
    </div>
  )
}
