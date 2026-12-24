import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { fraccionamientosEmpresaKeys } from '@/entities/fraccionamiento-empresa/hooks/fraccionamientos-empresa.keys'
import type { AdministradorFraccionamiento } from '@/entities/fraccionamiento-empresa/types'
import { useRestablecerDobleFactorAdministrador } from '@/entities/soporte/hooks/use-soporte'
import { esquemaCodigoSoporte, type DatosCodigoSoporte } from '@/entities/soporte/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosCodigoSoporte> = {
  fields: ['codigo'],
}

interface DialogoRestablecerDobleFactorProps {
  fraccionamientoId: string
  administrador: AdministradorFraccionamiento | null
  alCerrar: () => void
}

/** Diálogo para restablecer el doble factor de un administrador (acción crítica). */
export function DialogoRestablecerDobleFactor({
  fraccionamientoId,
  administrador,
  alCerrar,
}: DialogoRestablecerDobleFactorProps) {
  return (
    <Dialog open={administrador !== null} onOpenChange={(sigue) => !sigue && alCerrar()}>
      <DialogContent>
        {administrador ? (
          <FormularioRestablecerDobleFactor
            fraccionamientoId={fraccionamientoId}
            administrador={administrador}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioRestablecerDobleFactor({
  fraccionamientoId,
  administrador,
  alCerrar,
}: {
  fraccionamientoId: string
  administrador: AdministradorFraccionamiento
  alCerrar: () => void
}) {
  const { t } = useTranslation('soporte')
  const queryClient = useQueryClient()
  const mutacion = useRestablecerDobleFactorAdministrador()
  const nombreVisible = administrador.nombre ?? administrador.correo ?? t('administrador.sinNombre')
  const formulario = useForm<DatosCodigoSoporte>({
    resolver: zodResolver(esquemaCodigoSoporte),
    defaultValues: { codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES)

  function enviar(datos: DatosCodigoSoporte) {
    if (mutacion.isPending) return
    mutacion.mutate(
      { fraccionamientoId, administradorId: administrador.id, datos },
      {
        onSuccess: async () => {
          await queryClient.invalidateQueries({
            queryKey: fraccionamientosEmpresaKeys.ficha(fraccionamientoId),
          })
          toast.success(t('dobleFactor.toastTitulo', { nombre: nombreVisible }))
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('dobleFactor.titulo', { nombre: nombreVisible })}
      descripcion={t('dobleFactor.descripcion')}
      aviso={<Alert tone="alert">{t('dobleFactor.aviso')}</Alert>}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('dobleFactor.enviar')}
      varianteEnviar="peligro"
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
