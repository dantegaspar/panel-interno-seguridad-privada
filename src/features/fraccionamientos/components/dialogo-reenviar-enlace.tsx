import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import {
  esquemaCodigoFraccionamiento,
  type AdministradorFraccionamiento,
  type DatosCodigoFraccionamiento,
} from '@/entities/fraccionamiento-empresa/types'
import { useReenviarEnlaceAdministrador } from '@/entities/soporte/hooks/use-soporte'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosCodigoFraccionamiento> = {
  fields: ['codigo'],
}

interface DialogoReenviarEnlaceProps {
  fraccionamientoId: string
  administrador: AdministradorFraccionamiento | null
  alCerrar: () => void
}

/** Diálogo propio para reenviar el enlace de contraseña de un administrador vigente. */
export function DialogoReenviarEnlace({
  fraccionamientoId,
  administrador,
  alCerrar,
}: DialogoReenviarEnlaceProps) {
  return (
    <Dialog open={administrador !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {administrador ? (
          <FormularioReenviarEnlace
            fraccionamientoId={fraccionamientoId}
            administrador={administrador}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioReenviarEnlace({
  fraccionamientoId,
  administrador,
  alCerrar,
}: {
  fraccionamientoId: string
  administrador: AdministradorFraccionamiento
  alCerrar: () => void
}) {
  const { t } = useTranslation('fraccionamientos')
  const mutacion = useReenviarEnlaceAdministrador()
  const nombreVisible = administrador.nombre ?? administrador.correo ?? t('sinNombre')
  const formulario = useForm<DatosCodigoFraccionamiento>({
    resolver: zodResolver(esquemaCodigoFraccionamiento),
    defaultValues: { codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES)

  function enviar(datos: DatosCodigoFraccionamiento) {
    if (mutacion.isPending) return
    mutacion.mutate(
      { fraccionamientoId, administradorId: administrador.id, datos },
      {
        onSuccess: (respuesta) => {
          if (respuesta.correoEnviado) {
            toast.success(t('reenviarEnlace.toastEnviado', { nombre: nombreVisible }), {
              description: t('reenviarEnlace.toastEnviadoDetalle'),
            })
          } else {
            toast.warning(t('reenviarEnlace.toastNoEnviado'), {
              description: t('reenviarEnlace.toastNoEnviadoDetalle'),
            })
          }
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('reenviarEnlace.titulo', { nombre: nombreVisible })}
      descripcion={t('reenviarEnlace.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('reenviarEnlace.enviar')}
      cargando={mutacion.isPending}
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
