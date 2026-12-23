import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeBajaPersonal } from '@/entities/personal/hooks/use-personal'
import { esquemaBajaPersonal, type DatosBajaPersonal, type PersonaPersonal } from '@/entities/personal/types'
import { ApiError, getErrorMessage } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { applyApiFieldErrors, getGeneralApiErrors, type ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosBajaPersonal> = {
  fields: ['codigo'],
}

function esCodigoInvalido(error: unknown): boolean {
  return error instanceof ApiError && error.slug === 'codigo-invalido'
}

interface DialogoBajaPersonalProps {
  persona: PersonaPersonal | null
  alCerrar: () => void
}

/** Diálogo para dar de baja a una persona del personal vigente. */
export function DialogoBajaPersonal({ persona, alCerrar }: DialogoBajaPersonalProps) {
  return (
    <Dialog open={persona !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {persona ? <FormularioBajaPersonal persona={persona} alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioBajaPersonal({
  persona,
  alCerrar,
}: Omit<DialogoBajaPersonalProps, 'persona'> & { persona: PersonaPersonal }) {
  const { t } = useTranslation('personal')
  const baja = useDarDeBajaPersonal()
  const nombreVisible = persona.nombre ?? persona.correo ?? t('sinNombre')
  const formulario = useForm<DatosBajaPersonal>({
    resolver: zodResolver(esquemaBajaPersonal),
    defaultValues: { codigo: '' },
  })
  const { errors } = formulario.formState

  function enviar(datos: DatosBajaPersonal) {
    if (baja.isPending) return
    baja.mutate(
      { personalId: persona.id, datos },
      {
        onSuccess: () => {
          toast.success(t('baja.toastTitulo', { nombre: nombreVisible }))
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

  const errorGeneral = esCodigoInvalido(baja.error)
    ? ''
    : getGeneralApiErrors(baja.error, OPCIONES_ERRORES).join('\n')

  return (
    <FormularioDialogo
      titulo={t('baja.titulo', { nombre: nombreVisible })}
      aviso={<Alert tone="alert">{t('baja.aviso')}</Alert>}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('baja.enviar')}
      varianteEnviar="peligro"
      cargando={baja.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
