import { useState, type ReactNode } from 'react'

import { useFichaGuardiaEmpresa } from '@/entities/guardia-empresa/hooks/use-guardia-empresa'
import type { AsignacionGuardiaEmpresa, FichaGuardiaEmpresa } from '@/entities/guardia-empresa/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDate, formatDateTime } from '@/utils/format'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { ChipEstado } from '@/components/patterns/chip-estado'
import { EstadoCargandoDetalle, EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'

import { agruparAsignacionesGuardia, TONO_ESTADO_GUARDIA_EMPRESA } from '../utils/presentacion'
import { DialogoAsignarGuardia } from './dialogo-asignar-guardia'
import {
  DialogoBajaGuardia,
  DialogoEditarGuardia,
  DialogoTerminarAsignacion,
} from './dialogos-acciones-guardia'

interface OpcionFraccionamiento {
  id: string
  nombre: string
  estaActivo: boolean
}

interface DetalleGuardiaPlantillaProps {
  guardiaEmpresaId: string | null
  fraccionamientos: readonly OpcionFraccionamiento[]
  nombresFraccionamientos: ReadonlyMap<string, string>
  alCerrar: () => void
}

type AccionGuardia = 'asignar' | 'editar' | 'baja' | null

/** Hoja lateral con la ficha de un guardia de la plantilla, sus asignaciones y acciones críticas. */
export function DetalleGuardiaPlantilla({
  guardiaEmpresaId,
  fraccionamientos,
  nombresFraccionamientos,
  alCerrar,
}: DetalleGuardiaPlantillaProps) {
  return (
    <Sheet open={guardiaEmpresaId !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
      {guardiaEmpresaId ? (
        <HojaGuardiaAbierta
          key={guardiaEmpresaId}
          guardiaEmpresaId={guardiaEmpresaId}
          fraccionamientos={fraccionamientos}
          nombresFraccionamientos={nombresFraccionamientos}
        />
      ) : null}
    </Sheet>
  )
}

function HojaGuardiaAbierta({
  guardiaEmpresaId,
  fraccionamientos,
  nombresFraccionamientos,
}: Omit<DetalleGuardiaPlantillaProps, 'guardiaEmpresaId' | 'alCerrar'> & { guardiaEmpresaId: string }) {
  const { t } = useTranslation('guardias')
  const [accion, setAccion] = useState<AccionGuardia>(null)
  const [asignacionPorTerminar, setAsignacionPorTerminar] = useState<AsignacionGuardiaEmpresa | null>(null)
  const consulta = useFichaGuardiaEmpresa(guardiaEmpresaId)
  const guardia = consulta.data
  const nombreMostrado = guardia ? guardia.nombre || t('plantilla.sinNombre') : t('fichaPlantilla.titulo')

  return (
    <>
      <SheetContent className="max-w-lg overflow-y-auto">
        <SheetHeader>
          <SheetTitle className="pr-8 leading-snug">{nombreMostrado}</SheetTitle>
          {guardia ? (
            <SheetDescription className="cifras text-xs">{guardia.numeroEmpleado}</SheetDescription>
          ) : null}
        </SheetHeader>

        <CuerpoFicha
          consulta={consulta}
          nombresFraccionamientos={nombresFraccionamientos}
          alAbrirAccion={setAccion}
          alTerminarAsignacion={setAsignacionPorTerminar}
        />
      </SheetContent>

      {guardia ? (
        <>
          <DialogoAsignarGuardia
            guardia={accion === 'asignar' ? { id: guardia.id, nombre: nombreMostrado } : null}
            fraccionamientos={fraccionamientos}
            alCerrar={() => setAccion(null)}
          />
          <DialogoEditarGuardia
            guardia={guardia}
            abierto={accion === 'editar'}
            nombresFraccionamientos={nombresFraccionamientos}
            alCerrar={() => setAccion(null)}
          />
          <DialogoBajaGuardia
            guardia={guardia}
            abierto={accion === 'baja'}
            nombresFraccionamientos={nombresFraccionamientos}
            alCerrar={() => setAccion(null)}
          />
          <DialogoTerminarAsignacion
            guardiaEmpresaId={guardia.id}
            asignacion={asignacionPorTerminar}
            nombreFraccionamiento={
              asignacionPorTerminar
                ? (nombresFraccionamientos.get(asignacionPorTerminar.fraccionamientoId) ??
                  t('fichaPlantilla.fraccionamientoDesconocido'))
                : ''
            }
            alCerrar={() => setAsignacionPorTerminar(null)}
          />
        </>
      ) : null}
    </>
  )
}

function CuerpoFicha({
  consulta,
  nombresFraccionamientos,
  alAbrirAccion,
  alTerminarAsignacion,
}: {
  consulta: ReturnType<typeof useFichaGuardiaEmpresa>
  nombresFraccionamientos: ReadonlyMap<string, string>
  alAbrirAccion: (accion: AccionGuardia) => void
  alTerminarAsignacion: (asignacion: AsignacionGuardiaEmpresa) => void
}) {
  const { t } = useTranslation('guardias')
  if (consulta.isPending) return <EstadoCargandoDetalle />
  if (consulta.isError) {
    if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
    return <EstadoError error={consulta.error} esFicha alReintentar={() => void consulta.refetch()} />
  }

  const guardia = consulta.data
  const puedeAsignar = guardia.estado === 'asignado' || guardia.estado === 'sin_asignar'
  const puedeDarDeBaja = guardia.estado !== 'dado_de_baja'
  const grupos = agruparAsignacionesGuardia(guardia.asignaciones)

  return (
    <div className="flex flex-col gap-6 pt-2">
      {guardia.estado === 'baja_incompleta' ? (
        <Alert tone="danger">
          <div className="flex flex-col gap-3">
            <p>{t('fichaPlantilla.avisoBajaIncompleta')}</p>
            <div>
              <Button
                type="button"
                size="sm"
                variant="danger"
                className="max-sm:min-h-12"
                onClick={() => alAbrirAccion('baja')}
              >
                {t('fichaPlantilla.repetirBaja')}
              </Button>
            </div>
          </div>
        </Alert>
      ) : null}

      {guardia.curp === null && guardia.avisoCurp ? <Alert tone="alert">{guardia.avisoCurp}</Alert> : null}

      <div className="flex flex-wrap gap-2">
        {puedeAsignar ? (
          <Button
            type="button"
            size="sm"
            className="max-sm:min-h-12"
            onClick={() => alAbrirAccion('asignar')}
          >
            {t('fichaPlantilla.acciones.asignar')}
          </Button>
        ) : null}
        <Button
          type="button"
          size="sm"
          variant="secondary"
          className="max-sm:min-h-12"
          onClick={() => alAbrirAccion('editar')}
        >
          {t('fichaPlantilla.acciones.editar')}
        </Button>
        {puedeDarDeBaja ? (
          <Button
            type="button"
            size="sm"
            variant="danger"
            className="max-sm:min-h-12"
            onClick={() => alAbrirAccion('baja')}
          >
            {guardia.estado === 'baja_incompleta'
              ? t('fichaPlantilla.repetirBaja')
              : t('fichaPlantilla.acciones.darDeBaja')}
          </Button>
        ) : null}
      </div>

      <DatosGenerales guardia={guardia} />

      <section className="flex flex-col gap-4">
        <h3 className="text-sm font-semibold">{t('fichaPlantilla.asignacionesTitulo')}</h3>
        {guardia.asignaciones.length === 0 ? (
          <p className="text-sm text-texto-suave">{t('fichaPlantilla.sinAsignaciones')}</p>
        ) : (
          <div className="flex flex-col gap-5">
            <GrupoAsignaciones
              titulo={t('fichaPlantilla.grupos.vigentes')}
              asignaciones={grupos.vigentes}
              nombresFraccionamientos={nombresFraccionamientos}
              permitirTerminar
              alTerminar={alTerminarAsignacion}
            />
            <GrupoAsignaciones
              titulo={t('fichaPlantilla.grupos.futuras')}
              asignaciones={grupos.futuras}
              nombresFraccionamientos={nombresFraccionamientos}
              permitirTerminar
              alTerminar={alTerminarAsignacion}
            />
            <GrupoAsignaciones
              titulo={t('fichaPlantilla.grupos.terminadas')}
              asignaciones={grupos.terminadas}
              nombresFraccionamientos={nombresFraccionamientos}
            />
          </div>
        )}
      </section>
    </div>
  )
}

function DatosGenerales({ guardia }: { guardia: FichaGuardiaEmpresa }) {
  const { t } = useTranslation('guardias')
  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold">{t('fichaPlantilla.datosTitulo')}</h3>
      <dl className="divide-y divide-borde rounded-xl border border-borde px-4 text-sm">
        <Dato etiqueta={t('fichaPlantilla.numeroEmpleado')}>
          <span className="cifras">{guardia.numeroEmpleado}</span>
        </Dato>
        <Dato etiqueta={t('fichaPlantilla.nombre')}>{guardia.nombre || t('plantilla.sinNombre')}</Dato>
        <Dato etiqueta={t('fichaPlantilla.estado')}>
          <ChipEstado tono={TONO_ESTADO_GUARDIA_EMPRESA[guardia.estado]}>
            {t(`plantilla.estado.${guardia.estado}`)}
          </ChipEstado>
        </Dato>
        <Dato etiqueta={t('fichaPlantilla.puesto')}>{guardia.puesto}</Dato>
        <Dato etiqueta={t('fichaPlantilla.cuenta')}>
          <span className="flex flex-col items-end gap-0.5">
            <span>{guardia.tieneCuenta ? t('fichaPlantilla.conCuenta') : t('fichaPlantilla.sinCuenta')}</span>
            {guardia.tieneCuenta ? (
              <span className="text-xs font-normal text-texto-suave">{t('fichaPlantilla.notaCuenta')}</span>
            ) : null}
          </span>
        </Dato>
        <Dato etiqueta={t('fichaPlantilla.telefono')}>
          {guardia.telefono ?? t('fichaPlantilla.telefonoEnCuenta')}
        </Dato>
        <Dato etiqueta={t('fichaPlantilla.curp')}>
          <span className="font-mono text-xs">{guardia.curp ?? t('fichaPlantilla.curpNoDisponible')}</span>
        </Dato>
        <Dato etiqueta={t('fichaPlantilla.fechaAltaLaboral')}>{formatDate(guardia.fechaAltaLaboral)}</Dato>
        {guardia.fechaBajaLaboral ? (
          <Dato etiqueta={t('fichaPlantilla.fechaBajaLaboral')}>{formatDate(guardia.fechaBajaLaboral)}</Dato>
        ) : null}
        <Dato etiqueta={t('fichaPlantilla.fechaAceptacionRegistro')}>
          {guardia.fechaAceptacionRegistro
            ? formatDate(guardia.fechaAceptacionRegistro)
            : t('fichaPlantilla.sinAceptacionRegistro')}
        </Dato>
      </dl>
    </section>
  )
}

function GrupoAsignaciones({
  titulo,
  asignaciones,
  nombresFraccionamientos,
  permitirTerminar = false,
  alTerminar,
}: {
  titulo: string
  asignaciones: readonly AsignacionGuardiaEmpresa[]
  nombresFraccionamientos: ReadonlyMap<string, string>
  permitirTerminar?: boolean
  alTerminar?: (asignacion: AsignacionGuardiaEmpresa) => void
}) {
  const { t } = useTranslation('guardias')
  if (asignaciones.length === 0) return null

  return (
    <div className="flex flex-col gap-2">
      <h4 className="text-xs font-semibold tracking-wide text-texto-suave uppercase">{titulo}</h4>
      <ul className="divide-y divide-borde rounded-xl border border-borde text-sm">
        {asignaciones.map((asignacion) => {
          const nombreFraccionamiento =
            nombresFraccionamientos.get(asignacion.fraccionamientoId) ??
            t('fichaPlantilla.fraccionamientoDesconocido')
          const rango = asignacion.fin
            ? t('fichaPlantilla.rangoFechas', {
                inicio: formatDate(asignacion.inicio),
                fin: formatDate(asignacion.fin),
              })
            : t('fichaPlantilla.desdeFecha', { inicio: formatDate(asignacion.inicio) })
          return (
            <li key={asignacion.id} className="flex flex-col gap-2 px-4 py-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="font-medium">{nombreFraccionamiento}</span>
                  <span className="text-xs text-texto-suave">{rango}</span>
                  {!asignacion.fin ? (
                    <span className="text-xs text-texto-tenue">{t('fichaPlantilla.sinFin')}</span>
                  ) : null}
                  {asignacion.terminadaEn ? (
                    <span className="text-xs text-texto-suave">
                      {t('fichaPlantilla.terminadaEn', { fecha: formatDateTime(asignacion.terminadaEn) })}
                    </span>
                  ) : null}
                  {asignacion.comoTermino ? (
                    <span className="text-xs font-medium text-texto-suave">
                      {t(`fichaPlantilla.comoTermino.${asignacion.comoTermino}`)}
                    </span>
                  ) : null}
                </div>
                {permitirTerminar && alTerminar ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="max-sm:min-h-12"
                    onClick={() => alTerminar(asignacion)}
                  >
                    {t('fichaPlantilla.acciones.terminarAsignacion')}
                  </Button>
                ) : null}
              </div>
            </li>
          )
        })}
      </ul>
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
