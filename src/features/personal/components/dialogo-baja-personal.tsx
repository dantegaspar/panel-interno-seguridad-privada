import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeBajaPersonal } from '@/entities/personal/hooks/use-personal'
import { esquemaBajaPersonal, type DatosBajaPersonal, type PersonaPersonal } from '@/entities/personal/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosBajaPersonal> = {
  fields: ['codigo'],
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
  const errorGeneral = useErroresFormularioCodigo(formulario, baja, OPCIONES_ERRORES)

  function enviar(datos: DatosBajaPersonal) {
    if (baja.isPending) return
    baja.mutate(
      { personalId: persona.id, datos },
      {
        onSuccess: () => {
          toast.success(t('baja.toastTitulo', { nombre: nombreVisible }))
          alCerrar()
        },
      },
    )
  }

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
