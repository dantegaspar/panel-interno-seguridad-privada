import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { useCancelarOrdenServicio } from '@/entities/orden-servicio/hooks/use-orden-servicio'
import {
  esquemaCancelarOrden,
  MOTIVOS_CANCELACION_ORDEN,
  type DatosCancelarOrden,
  type OrdenServicio,
} from '@/entities/orden-servicio/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

import { invalidarConsultasOrden } from '../utils/presentacion'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosCancelarOrden> = {
  fields: ['clave', 'texto', 'codigo'],
  fieldMap: { motivo: 'clave', 'motivo.clave': 'clave', 'motivo.texto': 'texto' },
}

interface DialogoCancelarOrdenProps {
  orden: OrdenServicio | null
  alCerrar: () => void
  alActualizar: (orden: OrdenServicio) => void
}

/** Diálogo con código del autenticador para cancelar una orden abierta con motivo y explicación opcional o requerida. */
export function DialogoCancelarOrden({ orden, alCerrar, alActualizar }: DialogoCancelarOrdenProps) {
  return (
    <Dialog open={orden !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {orden ? (
          <FormularioCancelarOrden orden={orden} alCerrar={alCerrar} alActualizar={alActualizar} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioCancelarOrden({
  orden,
  alCerrar,
  alActualizar,
}: Omit<DialogoCancelarOrdenProps, 'orden'> & { orden: OrdenServicio }) {
  const { t } = useTranslation('ordenes')
  const queryClient = useQueryClient()
  const cancelar = useCancelarOrdenServicio()
  const formulario = useForm<DatosCancelarOrden>({
    resolver: zodResolver(esquemaCancelarOrden),
    defaultValues: {
      clave: MOTIVOS_CANCELACION_ORDEN[0],
      texto: '',
      codigo: '',
    },
  })
  const clave = useWatch({ control: formulario.control, name: 'clave' })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, cancelar, OPCIONES_ERRORES)

  function enviar(datos: DatosCancelarOrden) {
    if (cancelar.isPending) return
    cancelar.mutate(
      { ordenServicioId: orden.id, datos },
      {
        onSuccess: (actualizada) => {
          void invalidarConsultasOrden(queryClient, actualizada.fraccionamientoId, actualizada.equipos)
          toast.success(t('cancelar.toastTitulo'))
          alActualizar(actualizada)
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('cancelar.titulo')}
      descripcion={t('cancelar.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('cancelar.enviar')}
      varianteEnviar="peligro"
      cargando={cancelar.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Controller
        control={formulario.control}
        name="clave"
        render={({ field }) => (
          <Campo
            id="cancelar-orden-motivo-clave"
            etiqueta={t('cancelar.motivoClave')}
            error={errors.clave?.message}
            requerido
          >
            <Select name={field.name} value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="cancelar-orden-motivo-clave" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MOTIVOS_CANCELACION_ORDEN.map((motivo) => (
                  <SelectItem key={motivo} value={motivo}>
                    {t(`motivosCancelacion.${motivo}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />

      <Campo
        id="cancelar-orden-motivo-texto"
        etiqueta={t('cancelar.motivoTexto')}
        ayuda={t('cancelar.motivoTextoAyuda')}
        error={errors.texto?.message}
        requerido={clave === 'otro'}
      >
        <Textarea
          id="cancelar-orden-motivo-texto"
          rows={3}
          maxLength={500}
          {...formulario.register('texto')}
        />
      </Campo>

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
