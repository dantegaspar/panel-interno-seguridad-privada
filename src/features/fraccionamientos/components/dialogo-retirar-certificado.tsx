import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { fraccionamientosEmpresaKeys } from '@/entities/fraccionamiento-empresa/hooks/fraccionamientos-empresa.keys'
import { useTodosLosEquiposFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import type { EquipoFraccionamiento } from '@/entities/fraccionamiento-empresa/types'
import {
  useOrdenesParaRetiro,
  useRetirarCertificadoControlador,
} from '@/entities/instalacion/hooks/use-instalacion'
import {
  esquemaRetirarCertificado,
  type ControladorInstalado,
  type DatosRetirarCertificado,
  type OrdenServicio,
} from '@/entities/instalacion/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { formatDateTime } from '@/utils/format'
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

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosRetirarCertificado> = {
  fields: ['ordenServicioId', 'equipoNuevoId', 'codigo'],
}

function obtenerControladoresNuevos(
  orden: OrdenServicio | undefined,
  equipoPorId: ReadonlyMap<string, EquipoFraccionamiento>,
): string[] {
  if (!orden || orden.tipo !== 'reemplazo') return []
  return orden.equiposNuevos.filter((id) => {
    const equipo = equipoPorId.get(id)
    return !equipo || equipo.tipo === 'controlador'
  })
}

interface DialogoRetirarCertificadoProps {
  fraccionamientoId: string
  controlador: ControladorInstalado | null
  alCerrar: () => void
}

/** Diálogo para retirar el certificado de un controlador dentro de una orden de reparación o reemplazo. */
export function DialogoRetirarCertificado({
  fraccionamientoId,
  controlador,
  alCerrar,
}: DialogoRetirarCertificadoProps) {
  return (
    <Dialog open={controlador !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {controlador ? (
          <FormularioRetirarCertificado
            fraccionamientoId={fraccionamientoId}
            controlador={controlador}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioRetirarCertificado({
  fraccionamientoId,
  controlador,
  alCerrar,
}: Omit<DialogoRetirarCertificadoProps, 'controlador'> & { controlador: ControladorInstalado }) {
  const { t } = useTranslation('instalacion')
  const queryClient = useQueryClient()
  const retiro = useRetirarCertificadoControlador(fraccionamientoId)
  const ordenes = useOrdenesParaRetiro(fraccionamientoId)
  const equipos = useTodosLosEquiposFraccionamiento(fraccionamientoId)
  const formulario = useForm<DatosRetirarCertificado>({
    resolver: zodResolver(esquemaRetirarCertificado),
    defaultValues: {
      ordenServicioId: '',
      equipoNuevoId: '',
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, retiro, OPCIONES_ERRORES)
  const ordenSeleccionadaId = useWatch({ control: formulario.control, name: 'ordenServicioId' })

  const equipoPorId = new Map((equipos.data ?? []).map((equipo) => [equipo.id, equipo]))
  const ordenSeleccionada = (ordenes.data ?? []).find((orden) => orden.id === ordenSeleccionadaId)
  const controladoresNuevos = obtenerControladoresNuevos(ordenSeleccionada, equipoPorId)
  const requiereElegirEquipoNuevo = controladoresNuevos.length > 1

  function describirEquipo(equipoId: string, indice: number, total: number): string {
    const equipo = equipoPorId.get(equipoId)
    if (equipo) {
      return t('altaControlador.opcionEquipo', { modelo: equipo.modelo, serie: equipo.numeroSerie })
    }
    return total > 1
      ? t('retirarCertificado.equipoNuevoSinDatosNumerado', { numero: indice + 1 })
      : t('retirarCertificado.equipoNuevoSinDatos')
  }

  function enviar(datos: DatosRetirarCertificado) {
    if (retiro.isPending) return
    if (requiereElegirEquipoNuevo && !datos.equipoNuevoId?.trim()) {
      formulario.setError('equipoNuevoId', { message: t('validacion.equipoNuevoRequerido') })
      formulario.setFocus('equipoNuevoId')
      return
    }
    retiro.mutate(
      {
        controladorId: controlador.id,
        datos: requiereElegirEquipoNuevo
          ? datos
          : { ordenServicioId: datos.ordenServicioId, codigo: datos.codigo },
      },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({
            queryKey: fraccionamientosEmpresaKeys.equipos(fraccionamientoId),
          })
          toast.success(t('retirarCertificado.toastTitulo', { serie: controlador.numeroSerie }))
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('retirarCertificado.titulo', { serie: controlador.numeroSerie })}
      descripcion={t('retirarCertificado.descripcion')}
      aviso={
        ordenes.isSuccess && ordenes.data.length === 0 ? (
          <Alert tone="info">{t('retirarCertificado.sinOrdenes')}</Alert>
        ) : null
      }
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('retirarCertificado.enviar')}
      varianteEnviar="peligro"
      cargando={retiro.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      {ordenes.isPending ? <EstadoCargandoLista filas={2} derecha="cifra" /> : null}
      {ordenes.isError ? (
        <EstadoError error={ordenes.error} alReintentar={() => void ordenes.refetch()} />
      ) : null}

      {equipos.isError ? (
        <EstadoError error={equipos.error} alReintentar={() => void equipos.refetch()} />
      ) : null}

      <Controller
        control={formulario.control}
        name="ordenServicioId"
        render={({ field }) => (
          <Campo
            id="retiro-orden-servicio"
            etiqueta={t('retirarCertificado.orden')}
            error={errors.ordenServicioId?.message}
            requerido
          >
            <Select
              name={field.name}
              value={valorParaSelect(field.value)}
              disabled={!ordenes.isSuccess || ordenes.data.length === 0}
              onValueChange={(valor) => {
                field.onChange(valorDesdeSelect(valor))
                formulario.setValue('equipoNuevoId', '')
              }}
            >
              <SelectTrigger id="retiro-orden-servicio" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>{t('retirarCertificado.ordenPlaceholder')}</SelectItem>
                {(ordenes.data ?? []).map((orden) => (
                  <SelectItem key={orden.id} value={orden.id}>
                    {t('retirarCertificado.opcionOrden', {
                      tipo: t(`retirarCertificado.tiposOrden.${orden.tipo as 'reparacion' | 'reemplazo'}`),
                      fecha: formatDateTime(orden.abiertaEn),
                    })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />

      {controladoresNuevos.length === 1 ? (
        <Alert tone="info">
          {t('retirarCertificado.equipoNuevoUnico', {
            equipo: describirEquipo(controladoresNuevos[0]!, 0, 1),
          })}
        </Alert>
      ) : null}

      {requiereElegirEquipoNuevo ? (
        <Controller
          control={formulario.control}
          name="equipoNuevoId"
          render={({ field }) => (
            <Campo
              id="retiro-equipo-nuevo"
              etiqueta={t('retirarCertificado.equipoNuevo')}
              error={errors.equipoNuevoId?.message}
              requerido
            >
              <Select
                name={field.name}
                value={valorParaSelect(field.value ?? '')}
                onValueChange={(valor) => field.onChange(valorDesdeSelect(valor))}
              >
                <SelectTrigger id="retiro-equipo-nuevo" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={VALOR_SELECT_VACIO}>
                    {t('retirarCertificado.equipoNuevoPlaceholder')}
                  </SelectItem>
                  {controladoresNuevos.map((equipoId, indice) => (
                    <SelectItem key={equipoId} value={equipoId}>
                      {describirEquipo(equipoId, indice, controladoresNuevos.length)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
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
