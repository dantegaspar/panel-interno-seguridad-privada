import { UserPlus } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { useFichaFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import type {
  AdministradorFraccionamiento,
  FichaFraccionamiento,
} from '@/entities/fraccionamiento-empresa/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ChipEstado } from '@/components/patterns/chip-estado'
import { EstadoCargandoDetalle, EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'

import { formatearDomicilio } from '../utils/domicilio'
import { DialogoAltaAdministrador } from './dialogo-alta-administrador'
import { DialogoBajaAdministrador } from './dialogo-baja-administrador'

interface DetalleFraccionamientoProps {
  fraccionamientoId: string | null
  puedeGestionarAdministradores: boolean
  alCerrar: () => void
}

/** Hoja lateral con la ficha del fraccionamiento y la gestión de sus administradores vigentes. */
export function DetalleFraccionamiento({
  fraccionamientoId,
  puedeGestionarAdministradores,
  alCerrar,
}: DetalleFraccionamientoProps) {
  const { t } = useTranslation('fraccionamientos')
  const [altaAbierta, setAltaAbierta] = useState(false)
  const [adminABaja, setAdminABaja] = useState<AdministradorFraccionamiento | null>(null)
  const consulta = useFichaFraccionamiento(fraccionamientoId)

  function cerrarHoja() {
    setAltaAbierta(false)
    setAdminABaja(null)
    alCerrar()
  }

  function renderContenido(): ReactNode {
    if (consulta.isPending) return <EstadoCargandoDetalle />
    if (consulta.isError) {
      if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
      return <EstadoError error={consulta.error} esFicha alReintentar={() => void consulta.refetch()} />
    }
    return (
      <ContenidoFicha
        ficha={consulta.data}
        puedeGestionarAdministradores={puedeGestionarAdministradores}
        alAgregarAdministrador={() => setAltaAbierta(true)}
        alDarDeBajaAdministrador={setAdminABaja}
      />
    )
  }

  return (
    <>
      <Sheet open={fraccionamientoId !== null} onOpenChange={(abierto) => !abierto && cerrarHoja()}>
        <SheetContent className="max-w-lg">
          {consulta.data ? (
            <SheetHeader>
              <SheetTitle className="pr-8 leading-snug">{consulta.data.fraccionamiento.nombre}</SheetTitle>
              <SheetDescription>
                {consulta.data.cliente ? consulta.data.cliente.razonSocial : t('sinCliente')}
              </SheetDescription>
            </SheetHeader>
          ) : (
            <SheetHeader>
              <SheetTitle className="pr-8 leading-snug">{t('columnas.fraccionamiento')}</SheetTitle>
            </SheetHeader>
          )}
          {renderContenido()}
        </SheetContent>
      </Sheet>

      {fraccionamientoId ? (
        <>
          <DialogoAltaAdministrador
            fraccionamientoId={fraccionamientoId}
            abierto={altaAbierta}
            alCerrar={() => setAltaAbierta(false)}
          />
          <DialogoBajaAdministrador
            fraccionamientoId={fraccionamientoId}
            administrador={adminABaja}
            esUltimo={consulta.data?.administradores.length === 1}
            alCerrar={() => setAdminABaja(null)}
          />
        </>
      ) : null}
    </>
  )
}

function ContenidoFicha({
  ficha,
  puedeGestionarAdministradores,
  alAgregarAdministrador,
  alDarDeBajaAdministrador,
}: {
  ficha: FichaFraccionamiento
  puedeGestionarAdministradores: boolean
  alAgregarAdministrador: () => void
  alDarDeBajaAdministrador: (administrador: AdministradorFraccionamiento) => void
}) {
  const { t } = useTranslation('fraccionamientos')
  const { fraccionamiento, cliente, administradores } = ficha

  return (
    <div className="flex flex-col gap-6">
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

      <section className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold">{t('detalle.administradores')}</h3>
          {puedeGestionarAdministradores && administradores.length === 0 ? (
            <Button size="sm" onClick={alAgregarAdministrador}>
              <UserPlus aria-hidden />
              {t('detalle.agregarAdministrador')}
            </Button>
          ) : null}
        </div>

        {administradores.length === 0 ? (
          <p className="text-sm text-texto-suave">{t('detalle.sinAdministradores')}</p>
        ) : (
          <ul className="divide-y divide-borde rounded-xl border border-borde">
            {administradores.map((administrador) => (
              <li key={administrador.id} className="flex flex-col gap-2 p-3 text-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col">
                    <span className="font-medium text-texto">{administrador.nombre ?? t('sinNombre')}</span>
                    <span className="truncate text-xs text-texto-suave">
                      {administrador.correo ?? t('sinCorreo')}
                    </span>
                  </div>
                  {puedeGestionarAdministradores ? (
                    <Button
                      variant="dangerSoft"
                      size="sm"
                      onClick={() => alDarDeBajaAdministrador(administrador)}
                    >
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
        )}
      </section>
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
