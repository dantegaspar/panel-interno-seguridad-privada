import { Plus, QrCode } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import {
  estadoConexionControlador,
  type EstadoConexionControlador,
} from '@/entities/instalacion/estado-conexion'
import { useCasetasInstalacion } from '@/entities/instalacion/hooks/use-instalacion'
import type { CarrilInstalado, CasetaInstalada, ControladorInstalado } from '@/entities/instalacion/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/utils/format'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
import {
  EstadoCargandoTarjetas,
  EstadoError,
  EstadoSinPermiso,
  EstadoVacio,
} from '@/components/patterns/estados'
import { LienzoSeccion } from '@/components/patterns/lienzo'

import { DialogoAltaCarril } from './dialogo-alta-carril'
import { DialogoAltaCaseta } from './dialogo-alta-caseta'
import { DialogoAltaControlador } from './dialogo-alta-controlador'
import { DialogoAltaLector } from './dialogo-alta-lector'
import { DialogoConfirmarVinculacion } from './dialogo-confirmar-vinculacion'
import { DialogoRetirarCertificado } from './dialogo-retirar-certificado'
import { DialogoVinculacionControlador } from './dialogo-vinculacion-controlador'
import { DialogoVinculacionTablet } from './dialogo-vinculacion-tablet'
import { SeccionCentinelas } from './seccion-centinelas'
import { SeccionLevantamientos } from './seccion-levantamientos'

interface SeccionInstalacionProps {
  fraccionamientoId: string
  fraccionamientoActivo: boolean
  puedeVer: boolean
}

/** Pestaña Instalación: casetas activas con carriles, lectores, controladores, tablets y su vinculación. */
export function SeccionInstalacion({
  fraccionamientoId,
  fraccionamientoActivo,
  puedeVer,
}: SeccionInstalacionProps) {
  const { t } = useTranslation('instalacion')
  const consulta = useCasetasInstalacion(fraccionamientoId, { enabled: puedeVer })

  const [altaCasetaAbierta, setAltaCasetaAbierta] = useState(false)
  const [casetaParaControlador, setCasetaParaControlador] = useState<CasetaInstalada | null>(null)
  const [casetaParaCarril, setCasetaParaCarril] = useState<CasetaInstalada | null>(null)
  const [casetaParaTablet, setCasetaParaTablet] = useState<CasetaInstalada | null>(null)
  const [carrilParaLector, setCarrilParaLector] = useState<CarrilInstalado | null>(null)
  const [controladorParaCodigo, setControladorParaCodigo] = useState<ControladorInstalado | null>(null)
  const [controladorParaConfirmar, setControladorParaConfirmar] = useState<ControladorInstalado | null>(null)
  const [controladorParaRetirar, setControladorParaRetirar] = useState<ControladorInstalado | null>(null)

  if (!puedeVer) return <EstadoSinPermiso />

  const casetas = consulta.data?.casetas ?? []
  const seriesControladoresEnUso = new Set(
    casetas.flatMap((caseta) => caseta.controladores.map((ctrl) => ctrl.numeroSerie)),
  )
  const seriesLectoresEnUso = new Set(
    casetas.flatMap((caseta) =>
      caseta.carriles.flatMap((carril) => (carril.lectorTag ? [carril.lectorTag.numeroSerie] : [])),
    ),
  )

  function renderContenido(): ReactNode {
    if (consulta.isPending) {
      return <EstadoCargandoTarjetas cantidad={2} className="grid-cols-1" contenido="definiciones" />
    }
    if (consulta.isError) {
      if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
      return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
    }
    if (casetas.length === 0) {
      return (
        <EstadoVacio
          titulo={t('vacio.titulo')}
          descripcion={t('vacio.descripcion')}
          accion={
            fraccionamientoActivo ? (
              <Button onClick={() => setAltaCasetaAbierta(true)}>
                <Plus aria-hidden />
                {t('acciones.nuevaCaseta')}
              </Button>
            ) : null
          }
        />
      )
    }

    return (
      <div className="flex flex-col gap-6">
        {casetas.map((caseta) => {
          const controladoresPorId = new Map(caseta.controladores.map((ctrl) => [ctrl.id, ctrl]))
          return (
            <Card key={caseta.id}>
              <CardHeader className="flex flex-col gap-3 border-b border-borde pb-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle>{caseta.nombre}</CardTitle>
                  <ChipEstado tono="neutro">{t(`tipoRed.${caseta.tipoRed}`)}</ChipEstado>
                </div>
                {fraccionamientoActivo ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setCasetaParaControlador(caseta)}>
                      <Plus aria-hidden />
                      {t('acciones.agregarControlador')}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setCasetaParaCarril(caseta)}>
                      <Plus aria-hidden />
                      {t('acciones.agregarCarril')}
                    </Button>
                    <Button variant="secondary" size="sm" onClick={() => setCasetaParaTablet(caseta)}>
                      <QrCode aria-hidden />
                      {t('acciones.vincularTablet')}
                    </Button>
                  </div>
                ) : null}
              </CardHeader>

              <CardContent className="divide-y divide-borde pt-0">
                <Subseccion titulo={t('secciones.carriles')}>
                  {caseta.carriles.length === 0 ? (
                    <p className="text-sm text-texto-suave">{t('secciones.sinCarriles')}</p>
                  ) : (
                    <ul className="divide-y divide-borde">
                      {caseta.carriles.map((carril) => {
                        const controlador = carril.controladorId
                          ? controladoresPorId.get(carril.controladorId)
                          : undefined
                        const puedeAgregarLector =
                          fraccionamientoActivo &&
                          carril.tipo === 'vehicular' &&
                          carril.controladorId !== null &&
                          carril.lectorTag === null

                        return (
                          <li
                            key={carril.id}
                            className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                          >
                            <div className="flex min-w-0 flex-col gap-1 text-sm">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-medium text-texto">{carril.nombre}</span>
                                <ChipEstado tono="neutro">{t(`carril.tipo.${carril.tipo}`)}</ChipEstado>
                                <ChipEstado tono="neutro">{t(`carril.sentido.${carril.sentido}`)}</ChipEstado>
                              </div>
                              <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-texto-suave">
                                <span>
                                  {controlador && carril.numeroRelevador !== null
                                    ? t('carril.controladorRelevador', {
                                        serie: controlador.numeroSerie,
                                        numero: carril.numeroRelevador,
                                      })
                                    : t('carril.sinControlador')}
                                </span>
                                <span>
                                  {carril.lectorTag
                                    ? t('carril.lector', {
                                        modelo: carril.lectorTag.modelo,
                                        serie: carril.lectorTag.numeroSerie,
                                      })
                                    : t('carril.sinLector')}
                                </span>
                              </div>
                            </div>
                            {puedeAgregarLector ? (
                              <Button
                                variant="secondary"
                                size="sm"
                                className="self-start sm:self-center"
                                onClick={() => setCarrilParaLector(carril)}
                              >
                                <Plus aria-hidden />
                                {t('acciones.agregarLector')}
                              </Button>
                            ) : null}
                          </li>
                        )
                      })}
                    </ul>
                  )}
                </Subseccion>

                <Subseccion titulo={t('secciones.controladores')}>
                  {caseta.controladores.length === 0 ? (
                    <p className="text-sm text-texto-suave">{t('secciones.sinControladores')}</p>
                  ) : (
                    <ul className="divide-y divide-borde">
                      {caseta.controladores.map((controlador) => (
                        <li
                          key={controlador.id}
                          className="flex flex-col gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 flex-col gap-1 text-sm">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium text-texto">{controlador.modelo}</span>
                              <ChipConexionControlador controlador={controlador} />
                            </div>
                            <span className="cifras text-xs text-texto-suave">{controlador.numeroSerie}</span>
                          </div>
                          {fraccionamientoActivo ? (
                            <div className="flex flex-wrap items-center gap-2">
                              {controlador.tieneCertificado ? (
                                <Button
                                  variant="dangerSoft"
                                  size="sm"
                                  onClick={() => setControladorParaRetirar(controlador)}
                                >
                                  {t('acciones.retirarCertificado')}
                                </Button>
                              ) : (
                                <>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => setControladorParaCodigo(controlador)}
                                  >
                                    {t('acciones.codigoVinculacion')}
                                  </Button>
                                  <Button
                                    variant="secondary"
                                    size="sm"
                                    onClick={() => setControladorParaConfirmar(controlador)}
                                  >
                                    {t('acciones.confirmarVinculacion')}
                                  </Button>
                                </>
                              )}
                            </div>
                          ) : null}
                        </li>
                      ))}
                    </ul>
                  )}
                </Subseccion>

                <Subseccion titulo={t('secciones.tablets')}>
                  {caseta.tablets.length === 0 ? (
                    <p className="text-sm text-texto-suave">{t('secciones.sinTablets')}</p>
                  ) : (
                    <ul className="divide-y divide-borde">
                      {caseta.tablets.map((tablet) => (
                        <li
                          key={tablet.id}
                          className="flex flex-col gap-1 py-3 text-sm first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-medium text-texto">{tablet.nombre}</span>
                            <ChipEstado tono={tablet.estaActivada ? 'exito' : 'aviso'}>
                              {tablet.estaActivada ? t('tablet.activada') : t('tablet.pendienteActivar')}
                            </ChipEstado>
                            <ChipEstado tono={tablet.estaRegistrada ? 'info' : 'neutro'}>
                              {tablet.estaRegistrada ? t('tablet.registrada') : t('tablet.sinRegistrar')}
                            </ChipEstado>
                          </div>
                          <span className="text-xs text-texto-tenue">
                            {t('tablet.desde', { fecha: formatDateTime(tablet.creadoEn) })}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Subseccion>
              </CardContent>
            </Card>
          )
        })}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      {!fraccionamientoActivo ? <Alert tone="info">{t('avisoDadoDeBaja')}</Alert> : null}

      <LienzoSeccion
        titulo={t('resumen.titulo')}
        descripcion={consulta.data ? t('resumen.total', { count: casetas.length }) : undefined}
        acciones={
          fraccionamientoActivo && casetas.length > 0 ? (
            <Button size="sm" onClick={() => setAltaCasetaAbierta(true)}>
              <Plus aria-hidden />
              {t('acciones.nuevaCaseta')}
            </Button>
          ) : null
        }
      >
        {renderContenido()}
      </LienzoSeccion>

      {/* Con `key`: el aviso, la página y los diálogos no pasan de un fraccionamiento a otro. */}
      <SeccionCentinelas
        key={fraccionamientoId}
        fraccionamientoId={fraccionamientoId}
        fraccionamientoActivo={fraccionamientoActivo}
        puedeVer={puedeVer}
      />

      <SeccionLevantamientos
        fraccionamientoId={fraccionamientoId}
        fraccionamientoActivo={fraccionamientoActivo}
        casetas={casetas}
      />

      <DialogoAltaCaseta
        fraccionamientoId={fraccionamientoId}
        abierto={altaCasetaAbierta}
        alCerrar={() => setAltaCasetaAbierta(false)}
      />
      <DialogoAltaControlador
        fraccionamientoId={fraccionamientoId}
        caseta={casetaParaControlador}
        seriesEnUso={seriesControladoresEnUso}
        alCerrar={() => setCasetaParaControlador(null)}
      />
      <DialogoAltaCarril
        fraccionamientoId={fraccionamientoId}
        caseta={casetaParaCarril}
        alCerrar={() => setCasetaParaCarril(null)}
      />
      <DialogoAltaLector
        fraccionamientoId={fraccionamientoId}
        carril={carrilParaLector}
        seriesEnUso={seriesLectoresEnUso}
        alCerrar={() => setCarrilParaLector(null)}
      />
      <DialogoVinculacionTablet
        fraccionamientoId={fraccionamientoId}
        caseta={casetaParaTablet}
        alCerrar={() => setCasetaParaTablet(null)}
      />
      <DialogoVinculacionControlador
        fraccionamientoId={fraccionamientoId}
        controlador={controladorParaCodigo}
        alCerrar={() => setControladorParaCodigo(null)}
      />
      <DialogoConfirmarVinculacion
        fraccionamientoId={fraccionamientoId}
        controlador={controladorParaConfirmar}
        alCerrar={() => setControladorParaConfirmar(null)}
      />
      <DialogoRetirarCertificado
        fraccionamientoId={fraccionamientoId}
        controlador={controladorParaRetirar}
        alCerrar={() => setControladorParaRetirar(null)}
      />
    </div>
  )
}

function Subseccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3 py-4">
      <h3 className="text-xs font-semibold tracking-wide text-texto-suave uppercase">{titulo}</h3>
      {children}
    </div>
  )
}

const TONO_CONEXION: Record<EstadoConexionControlador['tipo'], TonoEstado> = {
  'certificado-pendiente': 'aviso',
  'conexion-sin-verificar': 'info',
  'sin-conexion-aun': 'aviso',
  conectado: 'exito',
  desconectado: 'peligro',
}

/** Certificado y conexión real son cosas distintas: solo el latido del aparato dice «Conectado». */
function ChipConexionControlador({ controlador }: { controlador: ControladorInstalado }) {
  const { t } = useTranslation('instalacion')
  const estado = estadoConexionControlador(controlador)
  return (
    <ChipEstado tono={TONO_CONEXION[estado.tipo]}>
      {estado.tipo === 'desconectado'
        ? t('controlador.estadoConexion.desconectado', { fecha: formatDateTime(estado.desde) })
        : t(`controlador.estadoConexion.${estado.tipo}`)}
    </ChipEstado>
  )
}
