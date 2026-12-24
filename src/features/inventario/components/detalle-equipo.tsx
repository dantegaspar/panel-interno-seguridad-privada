import { useState, type ReactNode } from 'react'

import { useEquipo, useMovimientosEquipo } from '@/entities/equipo/hooks/use-equipo'
import { movimientosPermitidos, type Equipo } from '@/entities/equipo/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatCurrency, formatDate, formatDateTime } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ChipEstado } from '@/components/patterns/chip-estado'
import {
  EstadoCargandoDetalle,
  EstadoCargandoLista,
  EstadoError,
  EstadoSinPermiso,
} from '@/components/patterns/estados'
import { Paginacion } from '@/components/patterns/paginacion'

import { TONO_ESTADO_EQUIPO, TONO_MOVIMIENTO_EQUIPO } from '../utils/presentacion'
import { DialogoEditarEquipo } from './dialogo-editar-equipo'
import {
  DialogoAsignarEquipo,
  DialogoBajaEquipo,
  DialogoDevolucionEquipo,
  DialogoPerdidaEquipo,
  DialogoReparacionEquipo,
} from './dialogo-movimiento-equipo'

type AccionAbierta = 'editar' | 'asignar' | 'devolucion' | 'reparacion' | 'perdida' | 'baja' | null

interface DetalleEquipoProps {
  equipoId: string | null
  puedeGestionar: boolean
  nombresFraccionamientos: ReadonlyMap<string, string>
  alCerrar: () => void
}

/** Hoja lateral con la ficha completa del equipo, sus acciones permitidas e historial paginado. */
export function DetalleEquipo({
  equipoId,
  puedeGestionar,
  nombresFraccionamientos,
  alCerrar,
}: DetalleEquipoProps) {
  return (
    <Sheet open={equipoId !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
      {equipoId ? (
        <HojaEquipoAbierta
          key={equipoId}
          equipoId={equipoId}
          puedeGestionar={puedeGestionar}
          nombresFraccionamientos={nombresFraccionamientos}
        />
      ) : null}
    </Sheet>
  )
}

function HojaEquipoAbierta({
  equipoId,
  puedeGestionar,
  nombresFraccionamientos,
}: Omit<DetalleEquipoProps, 'equipoId' | 'alCerrar'> & { equipoId: string }) {
  const { t } = useTranslation('inventario')
  const [accion, setAccion] = useState<AccionAbierta>(null)
  const [paginaMovimientos, setPaginaMovimientos] = useState(1)
  const ficha = useEquipo(equipoId)
  const movimientos = useMovimientosEquipo(equipoId, paginaMovimientos)

  return (
    <>
      <SheetContent className="max-w-lg">
        <SheetHeader>
          <SheetTitle className="pr-8 leading-snug">
            {ficha.data ? `${t(`tipo.${ficha.data.tipo}`)} · ${ficha.data.modelo}` : t('fichaEquipo.titulo')}
          </SheetTitle>
          {ficha.data ? (
            <SheetDescription className="font-mono text-xs">{ficha.data.numeroSerie}</SheetDescription>
          ) : null}
        </SheetHeader>
        <CuerpoFichaEquipo
          ficha={ficha}
          movimientos={movimientos}
          puedeGestionar={puedeGestionar}
          nombresFraccionamientos={nombresFraccionamientos}
          alAbrirAccion={setAccion}
          alCambiarPagina={setPaginaMovimientos}
        />
      </SheetContent>

      {ficha.data ? (
        <DialogosEquipo equipo={ficha.data} accion={accion} alCerrar={() => setAccion(null)} />
      ) : null}
    </>
  )
}

function CuerpoFichaEquipo({
  ficha,
  movimientos,
  puedeGestionar,
  nombresFraccionamientos,
  alAbrirAccion,
  alCambiarPagina,
}: {
  ficha: ReturnType<typeof useEquipo>
  movimientos: ReturnType<typeof useMovimientosEquipo>
  puedeGestionar: boolean
  nombresFraccionamientos: ReadonlyMap<string, string>
  alAbrirAccion: (accion: AccionAbierta) => void
  alCambiarPagina: (pagina: number) => void
}) {
  const { t } = useTranslation('inventario')
  if (ficha.isPending) return <EstadoCargandoDetalle />
  if (ficha.isError) {
    if (isPermissionDenied(ficha.error)) return <EstadoSinPermiso />
    return <EstadoError error={ficha.error} esFicha alReintentar={() => void ficha.refetch()} />
  }

  const equipo = ficha.data
  const nombreFraccionamiento = equipo.asignacion
    ? (nombresFraccionamientos.get(equipo.asignacion.fraccionamientoId) ??
      equipo.asignacion.fraccionamientoId)
    : null

  return (
    <div className="flex flex-col gap-6">
      <dl className="divide-y divide-borde text-sm">
        <Dato etiqueta={t('fichaEquipo.estado')}>
          <ChipEstado tono={TONO_ESTADO_EQUIPO[equipo.estado]}>{t(`estado.${equipo.estado}`)}</ChipEstado>
        </Dato>
        <Dato etiqueta={t('fichaEquipo.tipo')}>{t(`tipo.${equipo.tipo}`)}</Dato>
        <Dato etiqueta={t('fichaEquipo.modelo')}>{equipo.modelo}</Dato>
        <Dato etiqueta={t('fichaEquipo.numeroSerie')}>
          <span className="font-mono text-xs">{equipo.numeroSerie}</span>
        </Dato>
        <Dato etiqueta={t('fichaEquipo.costo')}>
          <span className="cifras">{formatCurrency(equipo.costoEnCentavos / 100)}</span>
        </Dato>
        <Dato etiqueta={t('fichaEquipo.garantia')}>
          {equipo.finGarantia ? formatDate(equipo.finGarantia) : t('sinGarantia')}
        </Dato>
        <Dato etiqueta={t('fichaEquipo.creadoEn')}>{formatDateTime(equipo.creadoEn)}</Dato>
      </dl>

      <section className="flex flex-col gap-2">
        <h3 className="text-sm font-semibold">{t('fichaEquipo.asignacion')}</h3>
        {equipo.asignacion ? (
          <dl className="divide-y divide-borde rounded-xl border border-borde px-3 text-sm">
            <Dato etiqueta={t('fichaEquipo.fraccionamiento')}>{nombreFraccionamiento}</Dato>
            <Dato etiqueta={t('fichaEquipo.modalidad')}>{t(`modalidad.${equipo.asignacion.modalidad}`)}</Dato>
            <Dato etiqueta={t('fichaEquipo.fechaEntrega')}>{formatDate(equipo.asignacion.fecha)}</Dato>
            <Dato etiqueta={t('fichaEquipo.referenciaActa')}>{equipo.asignacion.referenciaActa}</Dato>
          </dl>
        ) : (
          <p className="text-sm text-texto-suave">{t('sinAsignar')}</p>
        )}
      </section>

      {puedeGestionar ? <AccionesEquipo estado={equipo.estado} alAbrirAccion={alAbrirAccion} /> : null}

      <section className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">{t('fichaEquipo.historial')}</h3>
        <HistorialMovimientos
          consulta={movimientos}
          nombresFraccionamientos={nombresFraccionamientos}
          alCambiarPagina={alCambiarPagina}
        />
      </section>
    </div>
  )
}

function AccionesEquipo({
  estado,
  alAbrirAccion,
}: {
  estado: Equipo['estado']
  alAbrirAccion: (accion: AccionAbierta) => void
}) {
  const { t } = useTranslation('inventario')
  const permitidos = movimientosPermitidos(estado)
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{t('fichaEquipo.movimientos')}</h3>
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={() => alAbrirAccion('editar')}>
          {t('acciones.editar')}
        </Button>
        {permitidos.asignar ? (
          <Button size="sm" onClick={() => alAbrirAccion('asignar')}>
            {t('acciones.asignar')}
          </Button>
        ) : null}
        {permitidos.reparar ? (
          <Button variant="secondary" size="sm" onClick={() => alAbrirAccion('reparacion')}>
            {t('acciones.reparar')}
          </Button>
        ) : null}
        {permitidos.devolver ? (
          <Button variant="secondary" size="sm" onClick={() => alAbrirAccion('devolucion')}>
            {t('acciones.devolver')}
          </Button>
        ) : null}
        {permitidos.perder ? (
          <Button variant="dangerSoft" size="sm" onClick={() => alAbrirAccion('perdida')}>
            {t('acciones.perdida')}
          </Button>
        ) : null}
        {permitidos.darDeBaja ? (
          <Button variant="dangerSoft" size="sm" onClick={() => alAbrirAccion('baja')}>
            {t('acciones.baja')}
          </Button>
        ) : null}
      </div>
    </section>
  )
}

function DialogosEquipo({
  equipo,
  accion,
  alCerrar,
}: {
  equipo: Equipo
  accion: AccionAbierta
  alCerrar: () => void
}) {
  return (
    <>
      <DialogoEditarEquipo equipo={equipo} abierto={accion === 'editar'} alCerrar={alCerrar} />
      <DialogoAsignarEquipo equipo={equipo} abierto={accion === 'asignar'} alCerrar={alCerrar} />
      <DialogoDevolucionEquipo equipo={equipo} abierto={accion === 'devolucion'} alCerrar={alCerrar} />
      <DialogoReparacionEquipo equipo={equipo} abierto={accion === 'reparacion'} alCerrar={alCerrar} />
      <DialogoPerdidaEquipo equipo={equipo} abierto={accion === 'perdida'} alCerrar={alCerrar} />
      <DialogoBajaEquipo equipo={equipo} abierto={accion === 'baja'} alCerrar={alCerrar} />
    </>
  )
}

function HistorialMovimientos({
  consulta,
  nombresFraccionamientos,
  alCambiarPagina,
}: {
  consulta: ReturnType<typeof useMovimientosEquipo>
  nombresFraccionamientos: ReadonlyMap<string, string>
  alCambiarPagina: (pagina: number) => void
}) {
  const { t } = useTranslation('inventario')
  if (consulta.isPending) return <EstadoCargandoLista filas={3} />
  if (consulta.isError) {
    if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
    return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
  }
  if (consulta.data.total === 0) {
    return <p className="text-sm text-texto-suave">{t('fichaEquipo.sinMovimientos')}</p>
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="divide-y divide-borde rounded-xl border border-borde">
        {consulta.data.movimientos.map((movimiento) => {
          const estadoTexto = movimiento.estadoAnterior
            ? t('fichaEquipo.cambioEstado', {
                anterior: t(`estado.${movimiento.estadoAnterior}`),
                nuevo: t(`estado.${movimiento.estadoNuevo}`),
              })
            : t(`estado.${movimiento.estadoNuevo}`)
          const fraccionamiento = movimiento.fraccionamientoId
            ? (nombresFraccionamientos.get(movimiento.fraccionamientoId) ?? movimiento.fraccionamientoId)
            : null
          return (
            <li key={movimiento.id} className="flex flex-col gap-1.5 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <ChipEstado tono={TONO_MOVIMIENTO_EQUIPO[movimiento.tipo]}>
                  {t(`movimiento.${movimiento.tipo}`)}
                </ChipEstado>
                <span className="text-xs text-texto-tenue">{formatDateTime(movimiento.ocurridoEn)}</span>
              </div>
              <p className="font-medium text-texto">{estadoTexto}</p>
              {fraccionamiento ? (
                <p className="text-xs text-texto-suave">
                  {fraccionamiento}
                  {movimiento.modalidad ? ` · ${t(`modalidad.${movimiento.modalidad}`)}` : ''}
                  {movimiento.fechaDeEntrega ? ` · ${formatDate(movimiento.fechaDeEntrega)}` : ''}
                </p>
              ) : null}
              {movimiento.motivo ? (
                <p className="text-xs text-texto-suave">
                  {t('fichaEquipo.motivo', { motivo: t(`motivos.${movimiento.motivo}`) })}
                </p>
              ) : null}
              {movimiento.referencia ? (
                <p className="text-xs text-texto-tenue">
                  {t('fichaEquipo.referencia', { referencia: movimiento.referencia })}
                </p>
              ) : null}
            </li>
          )
        })}
      </ul>
      {consulta.data.total > consulta.data.porPagina ? (
        <Paginacion
          datos={{
            pagina: consulta.data.pagina,
            porPagina: consulta.data.porPagina,
            total: consulta.data.total,
          }}
          alCambiarPagina={alCambiarPagina}
        />
      ) : null}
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
