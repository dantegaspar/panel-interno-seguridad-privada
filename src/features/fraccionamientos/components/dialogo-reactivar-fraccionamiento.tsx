import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useReactivarFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import {
  esquemaCodigoFraccionamiento,
  type DatosCodigoFraccionamiento,
} from '@/entities/fraccionamiento-empresa/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosCodigoFraccionamiento> = {
  fields: ['codigo'],
}

interface DialogoReactivarFraccionamientoProps {
  fraccionamientoId: string
  nombre: string
  abierto: boolean
  alReactivar: () => void
  alCerrar: () => void
}

/** Diálogo para reactivar un fraccionamiento dado de baja. */
export function DialogoReactivarFraccionamiento({
  fraccionamientoId,
  nombre,
  abierto,
  alReactivar,
  alCerrar,
}: DialogoReactivarFraccionamientoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? (
          <FormularioReactivarFraccionamiento
            fraccionamientoId={fraccionamientoId}
            nombre={nombre}
            alReactivar={alReactivar}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioReactivarFraccionamiento({
  fraccionamientoId,
  nombre,
  alReactivar,
  alCerrar,
}: Omit<DialogoReactivarFraccionamientoProps, 'abierto'>) {
  const { t } = useTranslation('fraccionamientos')
  const reactivacion = useReactivarFraccionamiento(fraccionamientoId)
  const formulario = useForm<DatosCodigoFraccionamiento>({
    resolver: zodResolver(esquemaCodigoFraccionamiento),
    defaultValues: { codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, reactivacion, OPCIONES_ERRORES)

  function enviar(datos: DatosCodigoFraccionamiento) {
    if (reactivacion.isPending) return
    reactivacion.mutate(datos, {
      onSuccess: () => {
        alReactivar()
        toast.success(t('reactivacionFraccionamiento.toastTitulo', { nombre }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('reactivacionFraccionamiento.titulo', { nombre })}
      descripcion={t('reactivacionFraccionamiento.descripcion')}
      aviso={<Alert tone="info">{t('reactivacionFraccionamiento.avisoContrato')}</Alert>}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('reactivacionFraccionamiento.enviar')}
      cargando={reactivacion.isPending}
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
