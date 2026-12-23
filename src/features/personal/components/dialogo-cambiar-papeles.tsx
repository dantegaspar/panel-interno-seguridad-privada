import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useCambiarPapelesPersonal } from '@/entities/personal/hooks/use-personal'
import {
  esquemaCambiarPapeles,
  type DatosCambiarPapeles,
  type PersonaPersonal,
} from '@/entities/personal/types'
import { ApiError, getErrorMessage } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { applyApiFieldErrors, getGeneralApiErrors, type ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

import { SelectorPapeles } from './selector-papeles'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosCambiarPapeles> = {
  fields: ['papeles', 'codigo'],
}

function esCodigoInvalido(error: unknown): boolean {
  return error instanceof ApiError && error.slug === 'codigo-invalido'
}

interface DialogoCambiarPapelesProps {
  persona: PersonaPersonal | null
  sesionActualId: string | undefined
  alCerrar: () => void
}

/** Diálogo para reemplazar los papeles de una persona del personal. */
export function DialogoCambiarPapeles({ persona, sesionActualId, alCerrar }: DialogoCambiarPapelesProps) {
  return (
    <Dialog open={persona !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {persona ? (
          <FormularioCambiarPapeles persona={persona} sesionActualId={sesionActualId} alCerrar={alCerrar} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioCambiarPapeles({
  persona,
  sesionActualId,
  alCerrar,
}: Omit<DialogoCambiarPapelesProps, 'persona'> & { persona: PersonaPersonal }) {
  const { t } = useTranslation('personal')
  const cambiarPapeles = useCambiarPapelesPersonal(sesionActualId)
  const nombreVisible = persona.nombre ?? persona.correo ?? t('sinNombre')
  const formulario = useForm<DatosCambiarPapeles>({
    resolver: zodResolver(esquemaCambiarPapeles),
    defaultValues: { papeles: persona.papeles, codigo: '' },
  })
  const { errors } = formulario.formState

  function enviar(datos: DatosCambiarPapeles) {
    if (cambiarPapeles.isPending) return
    cambiarPapeles.mutate(
      { personalId: persona.id, datos },
      {
        onSuccess: () => {
          toast.success(t('cambiarPapeles.toastTitulo', { nombre: nombreVisible }))
          alCerrar()
        },
        onError: (error) => {
          // El código sirve una sola vez: se vacía antes de fijar los errores para no borrar el suyo.
          formulario.resetField('codigo')
          if (esCodigoInvalido(error)) {
            formulario.setError('codigo', { message: getErrorMessage(error) })
            formulario.setFocus('codigo')
            return
          }
          applyApiFieldErrors(error, formulario.setError, OPCIONES_ERRORES)
          formulario.setFocus('codigo')
        },
      },
    )
  }

  const errorGeneral = esCodigoInvalido(cambiarPapeles.error)
    ? ''
    : getGeneralApiErrors(cambiarPapeles.error, OPCIONES_ERRORES).join('\n')

  return (
    <FormularioDialogo
      titulo={t('cambiarPapeles.titulo', { nombre: nombreVisible })}
      descripcion={t('cambiarPapeles.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('cambiarPapeles.enviar')}
      cargando={cambiarPapeles.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Controller
        control={formulario.control}
        name="papeles"
        render={({ field }) => (
          <SelectorPapeles
            idPrefijo="cambiar-papel"
            etiqueta={t('cambiarPapeles.papeles')}
            error={errors.papeles?.message}
            seleccionados={field.value}
            alCambiar={field.onChange}
          />
        )}
      />

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
