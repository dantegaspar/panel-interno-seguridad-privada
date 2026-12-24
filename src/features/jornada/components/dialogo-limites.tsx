import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useGuardarLimitesJornada } from '@/entities/jornada/hooks/use-jornada'
import {
  esquemaCapturaLimitesJornada,
  horasSemanalesValidas,
  type DatosCapturaLimitesJornada,
  type LimitesJornada,
} from '@/entities/jornada/types'
import { ApiError, getErrorMessage } from '@/lib/api/client'
import { classifyError } from '@/lib/api/errors'
import { useTranslation } from '@/lib/i18n'
import { applyApiFieldErrors, type ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosCapturaLimitesJornada> = {
  fields: ['jornadaSemanalHoras', 'horasExtraSemanalesHoras'],
}

interface DialogoLimitesJornadaProps {
  abierto: boolean
  anio: number
  limitesActuales: LimitesJornada | null
  alCerrar: () => void
}

/** Diálogo para capturar o reemplazar la jornada máxima y el tope de horas extra semanales de un año. */
export function DialogoLimitesJornada({
  abierto,
  anio,
  limitesActuales,
  alCerrar,
}: DialogoLimitesJornadaProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? (
          <FormularioLimitesJornada anio={anio} limitesActuales={limitesActuales} alCerrar={alCerrar} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function elegirPrimerCampoConError(error: unknown): 'jornadaSemanalHoras' | 'horasExtraSemanalesHoras' {
  if (error instanceof ApiError && classifyError(error) === 'api') {
    for (const { campo } of error.fieldErrors) {
      if (campo === 'jornadaSemanalHoras' || campo === 'horasExtraSemanalesHoras') return campo
    }
  }
  return 'jornadaSemanalHoras'
}

function FormularioLimitesJornada({
  anio,
  limitesActuales,
  alCerrar,
}: {
  anio: number
  limitesActuales: LimitesJornada | null
  alCerrar: () => void
}) {
  const { t } = useTranslation('jornada')
  const guardar = useGuardarLimitesJornada(anio)
  const [errorGeneral, setErrorGeneral] = useState('')

  const formulario = useForm<DatosCapturaLimitesJornada>({
    resolver: zodResolver(esquemaCapturaLimitesJornada),
    defaultValues: {
      jornadaSemanalHoras: limitesActuales ? String(limitesActuales.jornadaSemanalHoras) : '',
      horasExtraSemanalesHoras: limitesActuales ? String(limitesActuales.horasExtraSemanalesHoras) : '',
    },
  })
  const { errors } = formulario.formState

  function enviar(datos: DatosCapturaLimitesJornada) {
    if (guardar.isPending) return
    if (limitesActuales) {
      const nuevaJornada = horasSemanalesValidas(datos.jornadaSemanalHoras)
      const nuevasExtra = horasSemanalesValidas(datos.horasExtraSemanalesHoras)
      if (
        nuevaJornada === limitesActuales.jornadaSemanalHoras &&
        nuevasExtra === limitesActuales.horasExtraSemanalesHoras
      ) {
        setErrorGeneral(t('limites.sinCambios'))
        formulario.setFocus('jornadaSemanalHoras')
        return
      }
    }
    setErrorGeneral('')
    guardar.mutate(datos, {
      onSuccess: () => {
        toast.success(t('limites.guardadoToast', { anio }))
        alCerrar()
      },
      onError: (error) => {
        const { generalMessages } = applyApiFieldErrors(error, formulario.setError, OPCIONES_ERRORES)
        if (generalMessages.length > 0) setErrorGeneral(generalMessages.join('\n'))
        else if (!(error instanceof ApiError)) setErrorGeneral(getErrorMessage(error))
        formulario.setFocus(elegirPrimerCampoConError(error))
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={
        limitesActuales
          ? t('limites.dialogoTituloCambiar', { anio })
          : t('limites.dialogoTituloCapturar', { anio })
      }
      descripcion={t('limites.dialogoDescripcion', { anio })}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('limites.guardar')}
      cargando={guardar.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Campo
        id="limites-jornada-semanal"
        etiqueta={t('limites.jornadaSemanal')}
        error={errors.jornadaSemanalHoras?.message}
        requerido
      >
        <Input
          id="limites-jornada-semanal"
          inputMode="decimal"
          autoComplete="off"
          {...formulario.register('jornadaSemanalHoras')}
        />
      </Campo>

      <Campo
        id="limites-horas-extra"
        etiqueta={t('limites.horasExtraSemanales')}
        error={errors.horasExtraSemanalesHoras?.message}
        requerido
      >
        <Input
          id="limites-horas-extra"
          inputMode="decimal"
          autoComplete="off"
          {...formulario.register('horasExtraSemanalesHoras')}
        />
      </Campo>
    </FormularioDialogo>
  )
}
