import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Controller, useForm, useWatch, type Control } from 'react-hook-form'
import { toast } from 'sonner'

import { useTodosLosEquiposFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import type { EquipoFraccionamiento } from '@/entities/fraccionamiento-empresa/types'
import { useCasetasInstalacion } from '@/entities/instalacion/hooks/use-instalacion'
import { useCerrarOrdenServicio } from '@/entities/orden-servicio/hooks/use-orden-servicio'
import {
  esquemaCerrarOrden,
  type DatosFormularioCerrarOrden,
  type OrdenServicio,
  type TabletPorEnlazar,
} from '@/entities/orden-servicio/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  VALOR_SELECT_VACIO,
  valorDesdeSelect,
  valorParaSelect,
} from '@/components/ui/select'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { EstadoCargandoLista, EstadoError } from '@/components/patterns/estados'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

import { invalidarConsultasOrden } from '../utils/presentacion'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosFormularioCerrarOrden> = {
  fields: ['codigo'],
}

function idsCandidatosParaTablets(orden: OrdenServicio): readonly string[] {
  if (orden.tipo === 'mantenimiento' || orden.tipo === 'recuperacion') return []
  return orden.tipo === 'reemplazo' ? orden.equiposNuevos : orden.equipos
}

interface DialogoCerrarOrdenProps {
  orden: OrdenServicio | null
  alCerrar: () => void
  alActualizar: (orden: OrdenServicio) => void
}

/** Diálogo con código del autenticador para cerrar una orden abierta y enlazar tablets si falta. */
export function DialogoCerrarOrden({ orden, alCerrar, alActualizar }: DialogoCerrarOrdenProps) {
  return (
    <Dialog open={orden !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        {orden ? (
          <FormularioCerrarOrden orden={orden} alCerrar={alCerrar} alActualizar={alActualizar} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioCerrarOrden({
  orden,
  alCerrar,
  alActualizar,
}: Omit<DialogoCerrarOrdenProps, 'orden'> & { orden: OrdenServicio }) {
  const { t } = useTranslation('ordenes')
  const queryClient = useQueryClient()
  const cerrar = useCerrarOrdenServicio()

  const idsCandidatos = idsCandidatosParaTablets(orden)
  const consultarEquipos = idsCandidatos.length > 0

  const equipos = useTodosLosEquiposFraccionamiento(orden.fraccionamientoId, {
    enabled: consultarEquipos,
  })
  const tabletsPorEnlazar = (equipos.data ?? []).filter(
    (eq) => eq.tipo === 'tablet' && idsCandidatos.includes(eq.id) && eq.estado !== 'instalado',
  )

  const formulario = useForm<DatosFormularioCerrarOrden>({
    resolver: zodResolver(esquemaCerrarOrden),
    defaultValues: {
      tablets: {},
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, cerrar, OPCIONES_ERRORES)

  function enviar(datos: DatosFormularioCerrarOrden) {
    if (cerrar.isPending) return
    const seleccionadas: TabletPorEnlazar[] = Object.entries(datos.tablets)
      .filter((entry): entry is [string, string] => Boolean(entry[1]))
      .map(([equipoId, tabletId]) => ({ equipoId, tabletId }))

    cerrar.mutate(
      {
        ordenServicioId: orden.id,
        datos: {
          codigo: datos.codigo,
          ...(seleccionadas.length > 0 ? { tablets: seleccionadas } : {}),
        },
      },
      {
        onSuccess: (actualizada) => {
          void invalidarConsultasOrden(queryClient, actualizada.fraccionamientoId, actualizada.equipos)
          toast.success(t('cerrar.toastTitulo'))
          alActualizar(actualizada)
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('cerrar.titulo')}
      descripcion={t(`cerrar.efecto.${orden.tipo}`)}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('cerrar.enviar')}
      cargando={cerrar.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      {consultarEquipos && equipos.isPending ? <EstadoCargandoLista filas={2} derecha="chip" /> : null}
      {consultarEquipos && equipos.isError ? (
        <EstadoError error={equipos.error} alReintentar={() => void equipos.refetch()} />
      ) : null}

      {tabletsPorEnlazar.length > 0 ? (
        <SelectorTabletsOrden
          fraccionamientoId={orden.fraccionamientoId}
          tabletsPorEnlazar={tabletsPorEnlazar}
          control={formulario.control}
        />
      ) : null}

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}

function SelectorTabletsOrden({
  fraccionamientoId,
  tabletsPorEnlazar,
  control,
}: {
  fraccionamientoId: string
  tabletsPorEnlazar: readonly EquipoFraccionamiento[]
  control: Control<DatosFormularioCerrarOrden>
}) {
  const { t } = useTranslation('ordenes')
  const casetas = useCasetasInstalacion(fraccionamientoId)
  const enlacesActuales = useWatch({ control, name: 'tablets' })

  const tabletsDisponibles = (casetas.data?.casetas ?? []).flatMap((caseta) =>
    caseta.tablets
      .filter((tablet) => !tablet.estaRegistrada)
      .map((tablet) => ({ casetaNombre: caseta.nombre, tablet })),
  )

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-texto">{t('cerrar.tabletsTitulo')}</span>
        <span className="text-xs text-texto-tenue">{t('cerrar.tabletsAyuda')}</span>
      </div>

      {casetas.isPending ? <EstadoCargandoLista filas={2} derecha="chip" /> : null}
      {casetas.isError ? (
        <EstadoError error={casetas.error} alReintentar={() => void casetas.refetch()} />
      ) : null}
      {casetas.isSuccess && tabletsDisponibles.length === 0 ? (
        <Alert tone="info">{t('cerrar.sinTabletsCaseta')}</Alert>
      ) : null}

      {tabletsPorEnlazar.map((equipo) => {
        const tabletUsadaEnOtra = new Set(
          Object.entries(enlacesActuales)
            .filter(([otroEquipoId, tabletId]) => otroEquipoId !== equipo.id && Boolean(tabletId))
            .map(([, tabletId]) => tabletId),
        )
        return (
          <Controller
            key={equipo.id}
            control={control}
            name={`tablets.${equipo.id}`}
            defaultValue=""
            render={({ field }) => (
              <Campo
                id={`cerrar-orden-tablet-${equipo.id}`}
                etiqueta={t('ficha.opcionEquipo', {
                  modelo: equipo.modelo,
                  serie: equipo.numeroSerie,
                })}
              >
                <Select
                  name={field.name}
                  value={valorParaSelect(field.value ?? '')}
                  disabled={!casetas.isSuccess || tabletsDisponibles.length === 0}
                  onValueChange={(valor) => field.onChange(valorDesdeSelect(valor))}
                >
                  <SelectTrigger
                    id={`cerrar-orden-tablet-${equipo.id}`}
                    ref={field.ref}
                    onBlur={field.onBlur}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={VALOR_SELECT_VACIO}>{t('cerrar.tabletPlaceholder')}</SelectItem>
                    {tabletsDisponibles.map(({ casetaNombre, tablet }) => (
                      <SelectItem
                        key={tablet.id}
                        value={tablet.id}
                        disabled={tabletUsadaEnOtra.has(tablet.id)}
                      >
                        {t('cerrar.tabletOpcion', {
                          caseta: casetaNombre,
                          tablet: tablet.nombre,
                          estado: tablet.estaActivada
                            ? t('cerrar.tabletActivada')
                            : t('cerrar.tabletSinActivar'),
                        })}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Campo>
            )}
          />
        )
      })}
    </div>
  )
}
