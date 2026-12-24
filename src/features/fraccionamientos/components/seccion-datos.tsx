import { UserPlus } from 'lucide-react'
import { useCallback, useState, type ReactNode } from 'react'

import type {
  AdministradorFraccionamiento,
  FichaFraccionamiento,
} from '@/entities/fraccionamiento-empresa/types'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/utils/format'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { ChipEstado } from '@/components/patterns/chip-estado'
import { LienzoSeccion } from '@/components/patterns/lienzo'

import { formatearDomicilio } from '../utils/domicilio'
import { DialogoAltaAdministrador } from './dialogo-alta-administrador'
import { DialogoBajaAdministrador } from './dialogo-baja-administrador'
import { DialogoBajaFraccionamiento } from './dialogo-baja-fraccionamiento'
import { DialogoReactivarFraccionamiento } from './dialogo-reactivar-fraccionamiento'

interface SeccionDatosProps {
  ficha: FichaFraccionamiento
  puedeGestionarAdministradores: boolean
  esDireccion: boolean
}

/** Pestaña Datos del fraccionamiento: ficha general, baja/reactivación y administradores vigentes. */
export function SeccionDatos({ ficha, puedeGestionarAdministradores, esDireccion }: SeccionDatosProps) {
  const { t } = useTranslation('fraccionamientos')
  const { fraccionamiento, cliente, administradores } = ficha
  const [altaAdminAbierta, setAltaAdminAbierta] = useState(false)
  const [adminABaja, setAdminABaja] = useState<AdministradorFraccionamiento | null>(null)
  const [bajaFraccAbierta, setBajaFraccAbierta] = useState(false)
  const [reactivarAbierta, setReactivarAbierta] = useState(false)
  const [bajaPendienteSesiones, setBajaPendienteSesiones] = useState(false)

  const marcarSesionesPendientes = useCallback(() => setBajaPendienteSesiones(true), [])
  const limpiarSesionesPendientes = useCallback(() => setBajaPendienteSesiones(false), [])

  return (
    <div className="flex flex-col gap-10">
      {esDireccion && bajaPendienteSesiones && !fraccionamiento.estaActivo ? (
        <Alert tone="alert">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{t('detalle.avisoBajaSinCerrarSesiones')}</span>
            <Button variant="secondary" size="sm" onClick={() => setBajaFraccAbierta(true)}>
              {t('detalle.repetirBajaFraccionamiento')}
            </Button>
          </div>
        </Alert>
      ) : null}

      <LienzoSeccion
        acciones={
          <AccionEstadoFraccionamiento
            esDireccion={esDireccion}
            estaActivo={fraccionamiento.estaActivo}
            alDarDeBaja={() => setBajaFraccAbierta(true)}
            alReactivar={() => setReactivarAbierta(true)}
          />
        }
      >
        <Card>
          <CardContent className="pt-5">
            <dl className="divide-y divide-borde text-sm">
              <Dato etiqueta={t('detalle.estado')}>
                <ChipEstado tono={fraccionamiento.estaActivo ? 'exito' : 'neutro'}>
                  {fraccionamiento.estaActivo ? t('estado.activo') : t('estado.baja')}
                </ChipEstado>
              </Dato>
              <Dato etiqueta={t('detalle.cliente')}>{cliente ? cliente.razonSocial : t('sinCliente')}</Dato>
              <Dato etiqueta={t('detalle.domicilio')}>{formatearDomicilio(fraccionamiento.domicilio)}</Dato>
              <Dato etiqueta={t('detalle.zonaHoraria')}>{fraccionamiento.zonaHoraria}</Dato>
              <Dato etiqueta={t('detalle.perimetro')}>
                {fraccionamiento.tienePerimetro ? t('detalle.perimetroSi') : t('detalle.perimetroNo')}
              </Dato>
              <Dato etiqueta={t('detalle.fechaAlta')}>{formatDateTime(fraccionamiento.creadoEn)}</Dato>
            </dl>
          </CardContent>
        </Card>
      </LienzoSeccion>

      <LienzoSeccion
        titulo={t('detalle.administradores')}
        acciones={
          puedeGestionarAdministradores && administradores.length === 0 ? (
            <Button size="sm" onClick={() => setAltaAdminAbierta(true)}>
              <UserPlus aria-hidden />
              {t('detalle.agregarAdministrador')}
            </Button>
          ) : null
        }
      >
        {administradores.length === 0 ? (
          <p className="text-sm text-texto-suave">{t('detalle.sinAdministradores')}</p>
        ) : (
          <Card>
            <ul className="divide-y divide-borde">
              {administradores.map((administrador) => (
                <li key={administrador.id} className="flex flex-col gap-2 p-4 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 flex-col">
                      <span className="font-medium text-texto">{administrador.nombre ?? t('sinNombre')}</span>
                      <span className="truncate text-xs text-texto-suave">
                        {administrador.correo ?? t('sinCorreo')}
                      </span>
                    </div>
                    {puedeGestionarAdministradores ? (
                      <Button variant="dangerSoft" size="sm" onClick={() => setAdminABaja(administrador)}>
                        {t('detalle.darDeBajaAdministrador')}
                      </Button>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <ChipEstado tono={administrador.tieneDobleFactor ? 'exito' : 'aviso'}>
                      {administrador.tieneDobleFactor
                        ? t('detalle.dobleFactorActivo')
                        : t('detalle.dobleFactorSinActivar')}
                    </ChipEstado>
                    <ChipEstado tono={administrador.puedeGestionarListaRestringida ? 'info' : 'neutro'}>
                      {administrador.puedeGestionarListaRestringida
                        ? t('detalle.listaRestringidaSi')
                        : t('detalle.listaRestringidaNo')}
                    </ChipEstado>
                  </div>
                  <p className="text-xs text-texto-tenue">
                    {t('detalle.desde', { fecha: formatDateTime(administrador.desde) })}
                  </p>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </LienzoSeccion>

      <DialogoAltaAdministrador
        fraccionamientoId={fraccionamiento.id}
        abierto={altaAdminAbierta}
        alCerrar={() => setAltaAdminAbierta(false)}
      />
      <DialogoBajaAdministrador
        fraccionamientoId={fraccionamiento.id}
        administrador={adminABaja}
        esUltimo={administradores.length === 1}
        alCerrar={() => setAdminABaja(null)}
      />
      <DialogoBajaFraccionamiento
        fraccionamientoId={fraccionamiento.id}
        nombre={fraccionamiento.nombre}
        abierto={bajaFraccAbierta}
        alQuedarSesionesPendientes={marcarSesionesPendientes}
        alCompletarBaja={limpiarSesionesPendientes}
        alCerrar={() => setBajaFraccAbierta(false)}
      />
      <DialogoReactivarFraccionamiento
        fraccionamientoId={fraccionamiento.id}
        nombre={fraccionamiento.nombre}
        abierto={reactivarAbierta}
        alReactivar={limpiarSesionesPendientes}
        alCerrar={() => setReactivarAbierta(false)}
      />
    </div>
  )
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-texto-suave">{etiqueta}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}

function AccionEstadoFraccionamiento({
  esDireccion,
  estaActivo,
  alDarDeBaja,
  alReactivar,
}: {
  esDireccion: boolean
  estaActivo: boolean
  alDarDeBaja: () => void
  alReactivar: () => void
}) {
  const { t } = useTranslation('fraccionamientos')
  if (!esDireccion) return null
  if (estaActivo) {
    return (
      <Button variant="dangerSoft" size="sm" onClick={alDarDeBaja}>
        {t('detalle.darDeBajaFraccionamiento')}
      </Button>
    )
  }
  return (
    <Button size="sm" onClick={alReactivar}>
      {t('detalle.reactivarFraccionamiento')}
    </Button>
  )
}
