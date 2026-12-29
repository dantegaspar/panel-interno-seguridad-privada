import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useActualizarPermiteGuardiasPropios } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import {
  esquemaPermiteGuardiasPropios,
  type DatosPermiteGuardiasPropios,
} from '@/entities/fraccionamiento-empresa/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosPermiteGuardiasPropios> = {
  fields: ['codigo'],
}

interface DialogoGuardiasPropiosProps {
  fraccionamientoId: string
  nombre: string
  /** Nuevo estado solicitado; `null` mantiene cerrado el diálogo. */
  nuevoValor: boolean | null
  alCerrar: () => void
}

/** Diálogo con código del autenticador para activar o desactivar guardias propios en un fraccionamiento. */
export function DialogoGuardiasPropios({
  fraccionamientoId,
  nombre,
  nuevoValor,
  alCerrar,
}: DialogoGuardiasPropiosProps) {
  return (
    <Dialog open={nuevoValor !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {nuevoValor !== null ? (
          <FormularioGuardiasPropios
            key={String(nuevoValor)}
            fraccionamientoId={fraccionamientoId}
            nombre={nombre}
            permitir={nuevoValor}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioGuardiasPropios({
  fraccionamientoId,
  nombre,
  permitir,
  alCerrar,
}: {
  fraccionamientoId: string
  nombre: string
  permitir: boolean
  alCerrar: () => void
}) {
  const { t } = useTranslation('fraccionamientos')
  const mutacion = useActualizarPermiteGuardiasPropios(fraccionamientoId)
  const formulario = useForm<DatosPermiteGuardiasPropios>({
    resolver: zodResolver(esquemaPermiteGuardiasPropios),
    defaultValues: { permiteGuardiasPropios: permitir, codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES)

  function enviar(datos: DatosPermiteGuardiasPropios) {
    if (mutacion.isPending) return
    mutacion.mutate(
      { permiteGuardiasPropios: permitir, codigo: datos.codigo },
      {
        onSuccess: () => {
          toast.success(
            t(permitir ? 'guardiasPropios.toastActivado' : 'guardiasPropios.toastDesactivado', { nombre }),
          )
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t(permitir ? 'guardiasPropios.tituloActivar' : 'guardiasPropios.tituloDesactivar', {
        nombre,
      })}
      descripcion={t('guardiasPropios.descripcion')}
      aviso={
        <Alert tone={permitir ? 'info' : 'alert'}>
          {t(permitir ? 'guardiasPropios.avisoActivar' : 'guardiasPropios.avisoDesactivar')}
        </Alert>
      }
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t(permitir ? 'guardiasPropios.enviarActivar' : 'guardiasPropios.enviarDesactivar')}
      varianteEnviar={permitir ? 'primario' : 'peligro'}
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
