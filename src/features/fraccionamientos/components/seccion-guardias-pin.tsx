import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useRestablecerPinGuardia } from '@/entities/guardia-empresa/hooks/use-guardia-empresa'
import {
  esquemaRestablecerPin,
  type DatosRestablecerPin,
  type GuardiaFraccionamiento,
} from '@/entities/guardia-empresa/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { TooltipProvider } from '@/components/ui/tooltip'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { ValorCopiable } from '@/components/patterns/copiar'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosRestablecerPin> = {
  fields: ['codigo'],
}

interface SeccionGuardiasPinProps {
  fraccionamientoId: string
  guardia: GuardiaFraccionamiento | null
  alCerrar: () => void
}

/**
 * Diálogo para restablecer el PIN de un guardia. El PIN nuevo vive solo en estado local mientras el diálogo
 * sigue abierto y se descarta por completo al cerrarlo. Mientras se envía o se ve el PIN no se cierra con
 * Escape ni con un clic afuera: se perdería sin entregarlo.
 */
export function SeccionGuardiasPin({ fraccionamientoId, guardia, alCerrar }: SeccionGuardiasPinProps) {
  const [retenido, setRetenido] = useState(false)

  function cerrar() {
    setRetenido(false)
    alCerrar()
  }

  return (
    <Dialog open={guardia !== null} onOpenChange={(sigue) => !sigue && !retenido && cerrar()}>
      <DialogContent hideClose={retenido}>
        {guardia ? (
          <ContenidoPin
            fraccionamientoId={fraccionamientoId}
            guardia={guardia}
            alRetener={setRetenido}
            alCerrar={cerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function ContenidoPin({
  fraccionamientoId,
  guardia,
  alRetener,
  alCerrar,
}: {
  fraccionamientoId: string
  guardia: GuardiaFraccionamiento
  alRetener: (retenido: boolean) => void
  alCerrar: () => void
}) {
  const { t } = useTranslation('guardias')
  const mutacion = useRestablecerPinGuardia()
  const [pinGenerado, setPinGenerado] = useState<string | null>(null)
  const formulario = useForm<DatosRestablecerPin>({
    resolver: zodResolver(esquemaRestablecerPin),
    defaultValues: { codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES)

  function cerrarLimpiando() {
    setPinGenerado(null)
    mutacion.reset()
    alCerrar()
  }

  function enviar(datos: DatosRestablecerPin) {
    if (mutacion.isPending) return
    alRetener(true)
    mutacion.mutate(
      { fraccionamientoId, guardiaId: guardia.id, datos },
      {
        onSuccess: (respuesta) => {
          setPinGenerado(respuesta.pin)
          toast.success(t('pin.toastTitulo', { nombre: guardia.nombre }))
          mutacion.reset()
        },
        onError: () => alRetener(false),
      },
    )
  }

  if (pinGenerado !== null) {
    return (
      <div className="flex flex-col gap-4">
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">
            {t('pin.listoTitulo', { nombre: guardia.nombre })}
          </DialogTitle>
          <DialogDescription>{t('pin.listoAviso')}</DialogDescription>
        </DialogHeader>

        <Alert tone="alert">{t('pin.aviso')}</Alert>

        <div className="flex flex-col gap-1.5 rounded-xl border border-borde bg-fondo px-4 py-3">
          <span className="text-xs text-texto-suave">{t('pin.etiqueta')}</span>
          <TooltipProvider>
            <ValorCopiable
              texto={pinGenerado}
              que={t('pin.etiqueta')}
              className="cifras text-2xl font-semibold tracking-widest"
            />
          </TooltipProvider>
        </div>

        <DialogFooter>
          <Button type="button" onClick={cerrarLimpiando}>
            {t('pin.cerrar')}
          </Button>
        </DialogFooter>
      </div>
    )
  }

  return (
    <FormularioDialogo
      titulo={t('pin.titulo', { nombre: guardia.nombre })}
      descripcion={t('pin.descripcion')}
      aviso={<Alert tone="alert">{t('pin.aviso')}</Alert>}
      error={errorGeneral}
      alCancelar={cerrarLimpiando}
      etiquetaEnviar={t('pin.enviar')}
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
