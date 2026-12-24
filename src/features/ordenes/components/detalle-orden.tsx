import { useState, type ReactNode } from 'react'

import { useTodosLosEquiposFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import type { EquipoFraccionamiento } from '@/entities/fraccionamiento-empresa/types'
import { useCasetasInstalacion } from '@/entities/instalacion/hooks/use-instalacion'
import type { OrdenServicio } from '@/entities/orden-servicio/types'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ChipEstado } from '@/components/patterns/chip-estado'
import { EstadoCargandoLista, EstadoError } from '@/components/patterns/estados'

import { TONO_ESTADO_ORDEN } from '../utils/presentacion'
import { DialogoCancelarOrden } from './dialogo-cancelar-orden'
import { DialogoCerrarOrden } from './dialogo-cerrar-orden'

interface DetalleOrdenProps {
  orden: OrdenServicio | null
  nombreFraccionamiento: string
  alCerrar: () => void
  alActualizar: (orden: OrdenServicio) => void
}

/** Hoja lateral con la ficha de la orden seleccionada y sus acciones de cierre o cancelación. */
export function DetalleOrden({ orden, nombreFraccionamiento, alCerrar, alActualizar }: DetalleOrdenProps) {
  return (
    <Sheet open={orden !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
      {orden ? (
        <HojaOrdenAbierta
          key={orden.id}
          orden={orden}
          nombreFraccionamiento={nombreFraccionamiento}
          alActualizar={alActualizar}
        />
      ) : null}
    </Sheet>
  )
}

function obtenerNombreCaseta(
  casetaId: string | null,
  casetas: ReturnType<typeof useCasetasInstalacion>,
  t: ReturnType<typeof useTranslation<'ordenes'>>['t'],
): string {
  if (!casetaId) return t('ficha.sinCaseta')
  const caseta = casetas.data?.casetas.find((item) => item.id === casetaId)
  if (caseta) return caseta.nombre
  return casetas.isPending ? '…' : t('ficha.casetaDesconocida')
}

function HojaOrdenAbierta({
  orden,
  nombreFraccionamiento,
  alActualizar,
}: Omit<DetalleOrdenProps, 'orden' | 'alCerrar'> & { orden: OrdenServicio }) {
  const { t } = useTranslation('ordenes')
  const [cerrarAbierto, setCerrarAbierto] = useState(false)
  const [cancelarAbierto, setCancelarAbierto] = useState(false)

  const casetas = useCasetasInstalacion(orden.fraccionamientoId, {
    enabled: Boolean(orden.casetaId),
  })
  const equiposFraccionamiento = useTodosLosEquiposFraccionamiento(orden.fraccionamientoId, {
    enabled: orden.equipos.length > 0,
  })

  const nombreCaseta = obtenerNombreCaseta(orden.casetaId, casetas, t)

  return (
    <>
      <SheetContent className="max-w-lg">
        <SheetHeader>
          <SheetTitle className="pr-8 leading-snug">
            {t('ficha.titulo', { tipo: t(`tipo.${orden.tipo}`) })}
          </SheetTitle>
          <SheetDescription>{nombreFraccionamiento}</SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6">
          <dl className="divide-y divide-borde text-sm">
            <Dato etiqueta={t('ficha.estado')}>
              <ChipEstado tono={TONO_ESTADO_ORDEN[orden.estado]}>{t(`estado.${orden.estado}`)}</ChipEstado>
            </Dato>
            <Dato etiqueta={t('ficha.tipo')}>{t(`tipo.${orden.tipo}`)}</Dato>
            <Dato etiqueta={t('ficha.fraccionamiento')}>{nombreFraccionamiento}</Dato>
            <Dato etiqueta={t('ficha.caseta')}>{nombreCaseta}</Dato>
            <Dato etiqueta={t('ficha.reporte')}>
              {orden.reporteEquipoId ? t('ficha.conReporte') : t('ficha.sinReporte')}
            </Dato>
            <Dato etiqueta={t('ficha.abiertaEn')}>{formatDateTime(orden.abiertaEn)}</Dato>
            {orden.cerradaEn ? (
              <Dato etiqueta={t('ficha.cerradaEn')}>{formatDateTime(orden.cerradaEn)}</Dato>
            ) : null}
            {orden.canceladaEn ? (
              <Dato etiqueta={t('ficha.canceladaEn')}>{formatDateTime(orden.canceladaEn)}</Dato>
            ) : null}
            {orden.motivoCancelacion ? (
              <Dato etiqueta={t('ficha.motivoCancelacion')}>
                {t(`motivosCancelacion.${orden.motivoCancelacion}`)}
              </Dato>
            ) : null}
          </dl>

          <section className="flex flex-col gap-2">
            <h3 className="text-sm font-semibold">{t('ficha.equipos')}</h3>
            <ListaEquiposOrden orden={orden} consulta={equiposFraccionamiento} />
          </section>

          {orden.estado === 'abierta' ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-sm font-semibold">{t('ficha.acciones')}</h3>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={() => setCerrarAbierto(true)}>
                  {t('acciones.cerrar')}
                </Button>
                <Button variant="dangerSoft" size="sm" onClick={() => setCancelarAbierto(true)}>
                  {t('acciones.cancelar')}
                </Button>
              </div>
            </section>
          ) : null}
        </div>
      </SheetContent>

      <DialogoCerrarOrden
        orden={cerrarAbierto ? orden : null}
        alCerrar={() => setCerrarAbierto(false)}
        alActualizar={alActualizar}
      />
      <DialogoCancelarOrden
        orden={cancelarAbierto ? orden : null}
        alCerrar={() => setCancelarAbierto(false)}
        alActualizar={alActualizar}
      />
    </>
  )
}

function ListaEquiposOrden({
  orden,
  consulta,
}: {
  orden: OrdenServicio
  consulta: ReturnType<typeof useTodosLosEquiposFraccionamiento>
}) {
  const { t } = useTranslation('ordenes')

  if (orden.equipos.length === 0) {
    return <p className="text-sm text-texto-suave">{t('ficha.sinEquipos')}</p>
  }
  if (consulta.isPending) {
    return <EstadoCargandoLista filas={2} derecha="chip" />
  }
  if (consulta.isError) {
    return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
  }

  const equipoPorId = new Map<string, EquipoFraccionamiento>(
    (consulta.data ?? []).map((item) => [item.id, item]),
  )
  const nuevosSet = new Set(orden.equiposNuevos)

  return (
    <ul className="divide-y divide-borde rounded-xl border border-borde">
      {orden.equipos.map((equipoId) => {
        const equipo = equipoPorId.get(equipoId)
        const esNuevo = orden.tipo === 'reemplazo' && nuevosSet.has(equipoId)
        return (
          <li key={equipoId} className="flex flex-wrap items-center justify-between gap-2 p-3 text-sm">
            <div className="flex min-w-0 flex-col">
              {equipo ? (
                <>
                  <span className="font-medium text-texto">
                    {t(`equipoTipo.${equipo.tipo}`)} · {equipo.modelo}
                  </span>
                  <span className="font-mono text-xs text-texto-tenue">{equipo.numeroSerie}</span>
                </>
              ) : (
                <span className="text-texto-suave">{t('ficha.equipoSinRegistro')}</span>
              )}
            </div>
            {esNuevo ? <ChipEstado tono="marca">{t('ficha.equipoNuevo')}</ChipEstado> : null}
          </li>
        )
      })}
    </ul>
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
