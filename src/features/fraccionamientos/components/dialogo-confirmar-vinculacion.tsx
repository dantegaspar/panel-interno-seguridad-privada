import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useConfirmarVinculacionControlador } from '@/entities/instalacion/hooks/use-instalacion'
import {
  esquemaConfirmarVinculacion,
  LONGITUD_HUELLA_CONTROLADOR,
  type ControladorInstalado,
  type DatosConfirmarVinculacion,
} from '@/entities/instalacion/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { CampoHexadecimal } from '@/components/ui/campo-hexadecimal'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosConfirmarVinculacion> = {
  fields: ['huella', 'codigo'],
}

interface DialogoConfirmarVinculacionProps {
  fraccionamientoId: string
  controlador: ControladorInstalado | null
  alCerrar: () => void
}

/** Diálogo para confirmar la vinculación de un controlador con los primeros 16 caracteres de su huella. */
export function DialogoConfirmarVinculacion({
  fraccionamientoId,
  controlador,
  alCerrar,
}: DialogoConfirmarVinculacionProps) {
  return (
    <Dialog open={controlador !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {controlador ? (
          <FormularioConfirmarVinculacion
            fraccionamientoId={fraccionamientoId}
            controlador={controlador}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioConfirmarVinculacion({
  fraccionamientoId,
  controlador,
  alCerrar,
}: Omit<DialogoConfirmarVinculacionProps, 'controlador'> & { controlador: ControladorInstalado }) {
  const { t } = useTranslation('instalacion')
  const confirmacion = useConfirmarVinculacionControlador(fraccionamientoId)
  const formulario = useForm<DatosConfirmarVinculacion>({
    resolver: zodResolver(esquemaConfirmarVinculacion),
    defaultValues: { huella: '', codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, confirmacion, OPCIONES_ERRORES)

  function enviar(datos: DatosConfirmarVinculacion) {
    if (confirmacion.isPending) return
    confirmacion.mutate(
      { controladorId: controlador.id, datos },
      {
        onSuccess: () => {
          toast.success(t('confirmarVinculacion.toastTitulo', { serie: controlador.numeroSerie }))
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('confirmarVinculacion.titulo', { serie: controlador.numeroSerie })}
      descripcion={t('confirmarVinculacion.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('confirmarVinculacion.enviar')}
      cargando={confirmacion.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Campo
        id="confirmar-vinculacion-huella"
        etiqueta={t('confirmarVinculacion.huella')}
        ayuda={t('confirmarVinculacion.huellaAyuda')}
        error={errors.huella?.message}
        requerido
      >
        <Controller
          control={formulario.control}
          name="huella"
          render={({ field }) => (
            <CampoHexadecimal
              id="confirmar-vinculacion-huella"
              ref={field.ref}
              name={field.name}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
              longitud={LONGITUD_HUELLA_CONTROLADOR}
            />
          )}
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
