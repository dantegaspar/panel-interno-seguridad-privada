import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { useTodosLosReportesEquipo } from '@/entities/equipo/hooks/use-equipo'
import {
  useOpcionesFraccionamientos,
  useTodosLosEquiposFraccionamiento,
} from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useCasetasInstalacion } from '@/entities/instalacion/hooks/use-instalacion'
import { useAbrirOrdenServicio } from '@/entities/orden-servicio/hooks/use-orden-servicio'
import {
  esquemaAbrirOrden,
  MAX_EQUIPOS_ORDEN,
  TIPOS_ORDEN_SERVICIO,
  type DatosAbrirOrden,
  type TipoOrdenServicio,
} from '@/entities/orden-servicio/types'
import { ApiError, isPermissionDenied } from '@/lib/api/client'
import { classifyError } from '@/lib/api/errors'
import { useTranslation } from '@/lib/i18n'
import { applyApiFieldErrors, getGeneralApiErrors, type ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { NativeSelect } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EstadoCargandoLista, EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

import { invalidarConsultasOrden } from '../utils/presentacion'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAbrirOrden> = {
  fields: ['fraccionamientoId', 'tipo', 'casetaId', 'equipos', 'equiposNuevos', 'reporteEquipoId'],
}

interface DialogoAbrirOrdenProps {
  abierto: boolean
  alCerrar: () => void
}

/** Diálogo para abrir una orden de servicio (sin código del autenticador). */
export function DialogoAbrirOrden({ abierto, alCerrar }: DialogoAbrirOrdenProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        {abierto ? <FormularioAbrirOrden alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioAbrirOrden({ alCerrar }: { alCerrar: () => void }) {
  const { t } = useTranslation('ordenes')
  const queryClient = useQueryClient()
  const abrir = useAbrirOrdenServicio()
  const fraccionamientos = useOpcionesFraccionamientos()

  const formulario = useForm<DatosAbrirOrden>({
    resolver: zodResolver(esquemaAbrirOrden),
    defaultValues: {
      fraccionamientoId: '',
      tipo: TIPOS_ORDEN_SERVICIO[0],
      casetaId: '',
      equipos: [],
      equiposNuevos: [],
      reporteEquipoId: '',
    },
  })

  const fraccionamientoId = useWatch({ control: formulario.control, name: 'fraccionamientoId' })
  const tipo = useWatch({ control: formulario.control, name: 'tipo' })
  const equiposSeleccionados = useWatch({ control: formulario.control, name: 'equipos' })

  const casetas = useCasetasInstalacion(fraccionamientoId, { enabled: Boolean(fraccionamientoId) })
  const equiposFraccionamiento = useTodosLosEquiposFraccionamiento(fraccionamientoId, {
    enabled: Boolean(fraccionamientoId),
  })
  const reportes = useTodosLosReportesEquipo({ enabled: Boolean(fraccionamientoId) })

  const { errors } = formulario.formState
  const { setError, setFocus } = formulario

  useEffect(() => {
    if (abrir.isPending || !abrir.isError) return
    applyApiFieldErrors(abrir.error, setError, OPCIONES_ERRORES)
    if (!(abrir.error instanceof ApiError) || classifyError(abrir.error) !== 'api') return
    for (const { campo } of abrir.error.fieldErrors) {
      if (
        campo === 'fraccionamientoId' ||
        campo === 'tipo' ||
        campo === 'casetaId' ||
        campo === 'reporteEquipoId'
      ) {
        setFocus(campo)
        return
      }
    }
  }, [abrir.isPending, abrir.isError, abrir.error, setError, setFocus])

  const errorGeneral = abrir.isError ? getGeneralApiErrors(abrir.error, OPCIONES_ERRORES).join('\n') : ''

  const reportesDelFraccionamiento = (reportes.data ?? []).filter(
    (reporte) => reporte.fraccionamientoId === fraccionamientoId,
  )
  const equipoPorId = new Map((equiposFraccionamiento.data ?? []).map((item) => [item.id, item]))

  function cambiarFraccionamiento(nuevoId: string) {
    formulario.setValue('fraccionamientoId', nuevoId, { shouldValidate: Boolean(errors.fraccionamientoId) })
    formulario.setValue('casetaId', '')
    formulario.setValue('equipos', [])
    formulario.setValue('equiposNuevos', [])
    formulario.setValue('reporteEquipoId', '')
    formulario.clearErrors(['casetaId', 'equipos', 'equiposNuevos', 'reporteEquipoId'])
  }

  function cambiarTipo(nuevoTipo: TipoOrdenServicio) {
    formulario.setValue('tipo', nuevoTipo, { shouldValidate: Boolean(errors.tipo) })
    if (nuevoTipo !== 'reemplazo') {
      formulario.setValue('equiposNuevos', [])
      formulario.clearErrors('equiposNuevos')
    }
  }

  function enviar(datos: DatosAbrirOrden) {
    if (abrir.isPending) return
    abrir.mutate(datos, {
      onSuccess: (ordenCreada) => {
        void invalidarConsultasOrden(queryClient, ordenCreada.fraccionamientoId, ordenCreada.equipos)
        toast.success(t('abrir.toastTitulo'))
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('abrir.titulo')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('abrir.enviar')}
      cargando={abrir.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <ErrorCargaConsulta consulta={fraccionamientos} alReintentar={() => void fraccionamientos.refetch()} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={formulario.control}
          name="fraccionamientoId"
          render={({ field }) => (
            <Campo
              id="abrir-orden-fraccionamiento"
              etiqueta={t('abrir.fraccionamiento')}
              error={errors.fraccionamientoId?.message}
              requerido
            >
              <NativeSelect
                id="abrir-orden-fraccionamiento"
                disabled={fraccionamientos.isPending || fraccionamientos.isError}
                value={field.value}
                onBlur={field.onBlur}
                onChange={(evento) => cambiarFraccionamiento(evento.target.value)}
              >
                <option value="">{t('abrir.fraccionamientoPlaceholder')}</option>
                {(fraccionamientos.data ?? []).map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.nombre}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
          )}
        />

        <Controller
          control={formulario.control}
          name="tipo"
          render={({ field }) => (
            <Campo id="abrir-orden-tipo" etiqueta={t('abrir.tipo')} error={errors.tipo?.message} requerido>
              <NativeSelect
                id="abrir-orden-tipo"
                value={field.value}
                onBlur={field.onBlur}
                onChange={(evento) => cambiarTipo(evento.target.value as TipoOrdenServicio)}
              >
                {TIPOS_ORDEN_SERVICIO.map((opcion) => (
                  <option key={opcion} value={opcion}>
                    {t(`tipo.${opcion}`)}
                  </option>
                ))}
              </NativeSelect>
            </Campo>
          )}
        />
      </div>

      <div className="flex flex-col gap-2">
        <ErrorCargaConsulta
          habilitado={Boolean(fraccionamientoId)}
          consulta={casetas}
          alReintentar={() => void casetas.refetch()}
        />
        <Campo id="abrir-orden-caseta" etiqueta={t('abrir.caseta')} error={errors.casetaId?.message}>
          <NativeSelect
            id="abrir-orden-caseta"
            disabled={!fraccionamientoId || !casetas.isSuccess}
            {...formulario.register('casetaId')}
          >
            <option value="">{t('abrir.casetaPlaceholder')}</option>
            {(casetas.data?.casetas ?? []).map((caseta) => (
              <option key={caseta.id} value={caseta.id}>
                {caseta.nombre}
              </option>
            ))}
          </NativeSelect>
        </Campo>
      </div>

      <Controller
        control={formulario.control}
        name="equipos"
        render={({ field }) => (
          <div className="flex flex-col gap-2">
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-medium text-texto">{t('abrir.equipos')}</span>
              <span className="text-xs text-texto-tenue">{t('abrir.equiposAyuda')}</span>
            </div>

            {!fraccionamientoId ? (
              <p className="text-sm text-texto-suave">{t('abrir.equiposElegirFraccionamiento')}</p>
            ) : (
              <SelectorEquiposFraccionamiento
                consulta={equiposFraccionamiento}
                seleccionados={field.value}
                alCambiar={(nuevosEquipos) => {
                  field.onChange(nuevosEquipos)
                  const setSeleccionados = new Set(nuevosEquipos)
                  const nuevosActuales = formulario.getValues('equiposNuevos')
                  if (nuevosActuales.some((id) => !setSeleccionados.has(id))) {
                    formulario.setValue(
                      'equiposNuevos',
                      nuevosActuales.filter((actual) => setSeleccionados.has(actual)),
                    )
                  }
                }}
              />
            )}

            {errors.equipos?.message ? (
              <p className="animate-error-entra text-xs text-danger-texto" role="alert">
                {errors.equipos.message}
              </p>
            ) : null}
          </div>
        )}
      />

      {tipo === 'reemplazo' ? (
        <Controller
          control={formulario.control}
          name="equiposNuevos"
          render={({ field }) => (
            <div className="flex flex-col gap-2">
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium text-texto">{t('abrir.equiposNuevos')}</span>
                <span className="text-xs text-texto-tenue">{t('abrir.equiposNuevosAyuda')}</span>
              </div>

              {equiposSeleccionados.length === 0 ? (
                <p className="text-sm text-texto-suave">{t('abrir.equiposNuevosSinSeleccion')}</p>
              ) : (
                <div className="flex max-h-36 flex-col gap-2 overflow-y-auto rounded-lg border border-borde p-3">
                  {equiposSeleccionados.map((equipoId) => {
                    const equipo = equipoPorId.get(equipoId)
                    if (!equipo) return null
                    const id = `abrir-orden-equipo-nuevo-${equipoId}`
                    const marcado = field.value.includes(equipoId)
                    return (
                      <div key={equipoId} className="flex items-center gap-2.5">
                        <Checkbox
                          id={id}
                          checked={marcado}
                          onCheckedChange={(valor) => {
                            if (valor === true) {
                              if (marcado) return
                              field.onChange([...field.value, equipoId])
                              return
                            }
                            field.onChange(field.value.filter((actual) => actual !== equipoId))
                          }}
                        />
                        <Label htmlFor={id} className="cursor-pointer font-normal">
                          {t(`equipoTipo.${equipo.tipo}`)} · {equipo.modelo} ({equipo.numeroSerie})
                        </Label>
                      </div>
                    )
                  })}
                </div>
              )}

              {errors.equiposNuevos?.message ? (
                <p className="animate-error-entra text-xs text-danger-texto" role="alert">
                  {errors.equiposNuevos.message}
                </p>
              ) : null}
            </div>
          )}
        />
      ) : null}

      <div className="flex flex-col gap-2">
        <ErrorCargaConsulta
          habilitado={Boolean(fraccionamientoId)}
          consulta={reportes}
          alReintentar={() => void reportes.refetch()}
        />
        <Campo id="abrir-orden-reporte" etiqueta={t('abrir.reporte')} error={errors.reporteEquipoId?.message}>
          <NativeSelect
            id="abrir-orden-reporte"
            disabled={!fraccionamientoId || !reportes.isSuccess}
            {...formulario.register('reporteEquipoId')}
          >
            <option value="">{t('abrir.reportePlaceholder')}</option>
            {reportesDelFraccionamiento.map((reporte) => (
              <option key={reporte.id} value={reporte.id}>
                {reporte.nombreCaseta
                  ? t('abrir.reporteOpcionConCaseta', {
                      caseta: reporte.nombreCaseta,
                      motivo: t(`motivosReporte.${reporte.motivo}`),
                      texto: reporte.texto,
                    })
                  : t('abrir.reporteOpcion', {
                      motivo: t(`motivosReporte.${reporte.motivo}`),
                      texto: reporte.texto,
                    })}
              </option>
            ))}
          </NativeSelect>
        </Campo>
      </div>
    </FormularioDialogo>
  )
}

function ErrorCargaConsulta({
  habilitado = true,
  consulta,
  alReintentar,
}: {
  habilitado?: boolean
  consulta: { isError: boolean; error: unknown }
  alReintentar: () => void
}) {
  if (!habilitado || !consulta.isError) return null
  if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
  return <EstadoError error={consulta.error} alReintentar={alReintentar} />
}

function SelectorEquiposFraccionamiento({
  consulta,
  seleccionados,
  alCambiar,
}: {
  consulta: ReturnType<typeof useTodosLosEquiposFraccionamiento>
  seleccionados: readonly string[]
  alCambiar: (equipos: string[]) => void
}) {
  const { t } = useTranslation('ordenes')

  if (consulta.isPending) return <EstadoCargandoLista filas={2} derecha="chip" />
  if (consulta.isError) {
    return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
  }
  if (consulta.data.length === 0) {
    return <p className="text-sm text-texto-suave">{t('abrir.sinEquipos')}</p>
  }

  return (
    <div className="flex max-h-44 flex-col gap-2 overflow-y-auto rounded-lg border border-borde p-3">
      {consulta.data.map((equipo) => {
        const id = `abrir-orden-equipo-${equipo.id}`
        const marcado = seleccionados.includes(equipo.id)
        const limiteAlcanzado = !marcado && seleccionados.length >= MAX_EQUIPOS_ORDEN
        return (
          <div key={equipo.id} className="flex items-start gap-2.5">
            <Checkbox
              id={id}
              checked={marcado}
              disabled={limiteAlcanzado}
              onCheckedChange={(valor) => {
                if (valor === true) {
                  if (marcado || seleccionados.length >= MAX_EQUIPOS_ORDEN) return
                  alCambiar([...seleccionados, equipo.id])
                  return
                }
                alCambiar(seleccionados.filter((actual) => actual !== equipo.id))
              }}
            />
            <Label htmlFor={id} className="cursor-pointer leading-snug font-normal">
              <span>
                {t(`equipoTipo.${equipo.tipo}`)} · {equipo.modelo} ({equipo.numeroSerie})
              </span>
              <span className="ml-1.5 text-xs text-texto-tenue">{t(`estadoEquipo.${equipo.estado}`)}</span>
            </Label>
          </div>
        )
      })}
    </div>
  )
}
