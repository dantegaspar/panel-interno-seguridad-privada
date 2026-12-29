import { UserPlus } from 'lucide-react'
import { useCallback, useId, useState, type ReactNode } from 'react'

import type {
  AdministradorFraccionamiento,
  FichaFraccionamiento,
} from '@/entities/fraccionamiento-empresa/types'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/utils/format'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { ChipEstado } from '@/components/patterns/chip-estado'
import { LienzoSeccion } from '@/components/patterns/lienzo'

import { formatearDomicilio } from '../utils/domicilio'
import { DialogoAltaAdministrador } from './dialogo-alta-administrador'
import { DialogoBajaAdministrador } from './dialogo-baja-administrador'
import { DialogoBajaFraccionamiento } from './dialogo-baja-fraccionamiento'
import { DialogoCambioContrato } from './dialogo-cambio-contrato'
import { DialogoGuardiasPropios } from './dialogo-guardias-propios'
import { DialogoReactivarFraccionamiento } from './dialogo-reactivar-fraccionamiento'
import { DialogoReenviarEnlace } from './dialogo-reenviar-enlace'

interface SeccionDatosProps {
  ficha: FichaFraccionamiento
  puedeGestionarAdministradores: boolean
  puedeReenviarEnlace: boolean
  puedeCambiarContrato: boolean
  puedeGestionarGuardiasPropios: boolean
  esDireccion: boolean
}

/** Pestaña Datos del fraccionamiento: ficha general, guardias propios, baja/reactivación y administradores vigentes. */
export function SeccionDatos({
  ficha,
  puedeGestionarAdministradores,
  puedeReenviarEnlace,
  puedeCambiarContrato,
  puedeGestionarGuardiasPropios,
  esDireccion,
}: SeccionDatosProps) {
  const { t } = useTranslation('fraccionamientos')
  const { fraccionamiento, cliente, administradores } = ficha
  const idEtiquetaGuardiasPropios = useId()
  const idDescripcionGuardiasPropios = useId()
  const [altaAdminAbierta, setAltaAdminAbierta] = useState(false)
  const [adminABaja, setAdminABaja] = useState<AdministradorFraccionamiento | null>(null)
  const [adminEnlace, setAdminEnlace] = useState<AdministradorFraccionamiento | null>(null)
  const [cambioContratoAbierto, setCambioContratoAbierto] = useState(false)
  const [nuevoGuardiasPropios, setNuevoGuardiasPropios] = useState<boolean | null>(null)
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
          <AccionesDatosFraccionamiento
            esDireccion={esDireccion}
            estaActivo={fraccionamiento.estaActivo}
            tieneCliente={cliente !== null}
            puedeCambiarContrato={puedeCambiarContrato}
            alCambiarContrato={() => setCambioContratoAbierto(true)}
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
              <FilaGuardiasPropios
                permite={fraccionamiento.permiteGuardiasPropios}
                puedeGestionar={puedeGestionarGuardiasPropios}
                idEtiqueta={idEtiquetaGuardiasPropios}
                idDescripcion={idDescripcionGuardiasPropios}
                alCambiar={setNuevoGuardiasPropios}
              />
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
        <ListaAdministradores
          administradores={administradores}
          puedeGestionarAdministradores={puedeGestionarAdministradores}
          puedeReenviarEnlace={puedeReenviarEnlace}
          alReenviarEnlace={setAdminEnlace}
          alDarDeBaja={setAdminABaja}
        />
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
      <DialogoReenviarEnlace
        fraccionamientoId={fraccionamiento.id}
        administrador={adminEnlace}
        alCerrar={() => setAdminEnlace(null)}
      />
      <DialogoCambioContrato
        fraccionamientoId={fraccionamiento.id}
        nombreFraccionamiento={fraccionamiento.nombre}
        tieneCliente={cliente !== null}
        abierto={cambioContratoAbierto}
        alCerrar={() => setCambioContratoAbierto(false)}
      />
      <DialogoGuardiasPropios
        fraccionamientoId={fraccionamiento.id}
        nombre={fraccionamiento.nombre}
        nuevoValor={nuevoGuardiasPropios}
        alCerrar={() => setNuevoGuardiasPropios(null)}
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

function ListaAdministradores({
  administradores,
  puedeGestionarAdministradores,
  puedeReenviarEnlace,
  alReenviarEnlace,
  alDarDeBaja,
}: {
  administradores: AdministradorFraccionamiento[]
  puedeGestionarAdministradores: boolean
  puedeReenviarEnlace: boolean
  alReenviarEnlace: (administrador: AdministradorFraccionamiento) => void
  alDarDeBaja: (administrador: AdministradorFraccionamiento) => void
}) {
  const { t } = useTranslation('fraccionamientos')
  if (administradores.length === 0) {
    return <p className="text-sm text-texto-suave">{t('detalle.sinAdministradores')}</p>
  }
  return (
    <Card>
      <ul className="divide-y divide-borde">
        {administradores.map((administrador) => (
          <li key={administrador.id} className="flex flex-col gap-2 p-4 text-sm">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 flex-col">
                <span className="font-medium text-texto">{administrador.nombre ?? t('sinNombre')}</span>
                <span className="truncate text-xs text-texto-suave">
                  {administrador.correo ?? t('sinCorreo')}
                </span>
              </div>
              {puedeReenviarEnlace || puedeGestionarAdministradores ? (
                <div className="flex flex-wrap gap-2 sm:justify-end">
                  {puedeReenviarEnlace ? (
                    <Button variant="secondary" size="sm" onClick={() => alReenviarEnlace(administrador)}>
                      {t('detalle.reenviarEnlaceAdministrador')}
                    </Button>
                  ) : null}
                  {puedeGestionarAdministradores ? (
                    <Button variant="dangerSoft" size="sm" onClick={() => alDarDeBaja(administrador)}>
                      {t('detalle.darDeBajaAdministrador')}
                    </Button>
                  ) : null}
                </div>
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
  )
}

function FilaGuardiasPropios({
  permite,
  puedeGestionar,
  idEtiqueta,
  idDescripcion,
  alCambiar,
}: {
  permite: boolean
  puedeGestionar: boolean
  idEtiqueta: string
  idDescripcion: string
  alCambiar: (valor: boolean) => void
}) {
  const { t } = useTranslation('fraccionamientos')
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-2.5">
      <dt className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span id={idEtiqueta} className="text-texto">
          {t('guardiasPropios.etiqueta')}
        </span>
        <span id={idDescripcion} className="text-xs text-texto-suave">
          {t('guardiasPropios.descripcion')}
        </span>
      </dt>
      <dd className="flex shrink-0 items-center gap-2">
        <ChipEstado tono={permite ? 'exito' : 'neutro'}>
          {permite ? t('guardiasPropios.estadoSi') : t('guardiasPropios.estadoNo')}
        </ChipEstado>
        {puedeGestionar ? (
          <Switch
            checked={permite}
            aria-labelledby={idEtiqueta}
            aria-describedby={idDescripcion}
            onCheckedChange={alCambiar}
          />
        ) : null}
      </dd>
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

function AccionesDatosFraccionamiento({
  esDireccion,
  estaActivo,
  tieneCliente,
  puedeCambiarContrato,
  alCambiarContrato,
  alDarDeBaja,
  alReactivar,
}: {
  esDireccion: boolean
  estaActivo: boolean
  tieneCliente: boolean
  puedeCambiarContrato: boolean
  alCambiarContrato: () => void
  alDarDeBaja: () => void
  alReactivar: () => void
}) {
  const { t } = useTranslation('fraccionamientos')
  const mostrarContrato = puedeCambiarContrato && estaActivo
  if (!mostrarContrato && !esDireccion) return null
  return (
    <div className="flex flex-wrap gap-2">
      {mostrarContrato ? (
        <Button variant="secondary" size="sm" onClick={alCambiarContrato}>
          {tieneCliente ? t('detalle.cambiarContrato') : t('detalle.asignarContrato')}
        </Button>
      ) : null}
      <AccionEstadoFraccionamiento
        esDireccion={esDireccion}
        estaActivo={estaActivo}
        alDarDeBaja={alDarDeBaja}
        alReactivar={alReactivar}
      />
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
