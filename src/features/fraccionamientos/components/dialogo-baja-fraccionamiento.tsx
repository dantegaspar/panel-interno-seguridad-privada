import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeBajaFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import {
  esquemaCodigoFraccionamiento,
  type DatosCodigoFraccionamiento,
} from '@/entities/fraccionamiento-empresa/types'
import { ApiError } from '@/lib/api/client'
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

interface DialogoBajaFraccionamientoProps {
  fraccionamientoId: string
  nombre: string
  abierto: boolean
  alQuedarSesionesPendientes: () => void
  alCompletarBaja: () => void
  alCerrar: () => void
}

/** Diálogo para dar de baja un fraccionamiento (o repetir la baja si quedaron sesiones sin cerrar). */
export function DialogoBajaFraccionamiento({
  fraccionamientoId,
  nombre,
  abierto,
  alQuedarSesionesPendientes,
  alCompletarBaja,
  alCerrar,
}: DialogoBajaFraccionamientoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? (
          <FormularioBajaFraccionamiento
            fraccionamientoId={fraccionamientoId}
            nombre={nombre}
            alQuedarSesionesPendientes={alQuedarSesionesPendientes}
            alCompletarBaja={alCompletarBaja}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioBajaFraccionamiento({
  fraccionamientoId,
  nombre,
  alQuedarSesionesPendientes,
  alCompletarBaja,
  alCerrar,
}: Omit<DialogoBajaFraccionamientoProps, 'abierto'>) {
  const { t } = useTranslation('fraccionamientos')
  const baja = useDarDeBajaFraccionamiento(fraccionamientoId)
  const formulario = useForm<DatosCodigoFraccionamiento>({
    resolver: zodResolver(esquemaCodigoFraccionamiento),
    defaultValues: { codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, baja, OPCIONES_ERRORES)
  const esBajaSinCerrarSesiones =
    baja.isError && baja.error instanceof ApiError && baja.error.slug === 'baja-sin-cerrar-sesiones'

  useEffect(() => {
    if (esBajaSinCerrarSesiones) {
      alQuedarSesionesPendientes()
    }
  }, [esBajaSinCerrarSesiones, alQuedarSesionesPendientes])

  function enviar(datos: DatosCodigoFraccionamiento) {
    if (baja.isPending) return
    baja.mutate(datos, {
      onSuccess: () => {
        alCompletarBaja()
        toast.success(t('bajaFraccionamiento.toastTitulo', { nombre }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('bajaFraccionamiento.titulo', { nombre })}
      descripcion={t('bajaFraccionamiento.descripcion')}
      aviso={
        <Alert tone="alert">
          <p>{t('bajaFraccionamiento.queCambia')}</p>
          <p className="mt-1">{t('bajaFraccionamiento.queSigueIgual')}</p>
        </Alert>
      }
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={
        esBajaSinCerrarSesiones ? t('bajaFraccionamiento.enviarRepetir') : t('bajaFraccionamiento.enviar')
      }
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
