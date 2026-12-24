import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { usePedirCodigoVinculacionControlador } from '@/entities/instalacion/hooks/use-instalacion'
import {
  esquemaCodigoVinculacionControlador,
  type CodigoVinculacionControladorRespuesta,
  type ControladorInstalado,
  type DatosCodigoVinculacionControlador,
} from '@/entities/instalacion/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { ValorCopiable } from '@/components/patterns/copiar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

import { CuentaRegresivaVinculacion } from './cuenta-regresiva-vinculacion'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosCodigoVinculacionControlador> = {
  fields: ['codigo'],
}

interface DialogoVinculacionControladorProps {
  fraccionamientoId: string
  controlador: ControladorInstalado | null
  alCerrar: () => void
}

/**
 * Diálogo para pedir el código de vinculación de un controlador sin certificado.
 * El código vive solo en estado local y desaparece al cerrar el diálogo.
 */
export function DialogoVinculacionControlador({
  fraccionamientoId,
  controlador,
  alCerrar,
}: DialogoVinculacionControladorProps) {
  return (
    <Dialog open={controlador !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {controlador ? (
          <ContenidoVinculacionControlador
            fraccionamientoId={fraccionamientoId}
            controlador={controlador}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function ContenidoVinculacionControlador({
  fraccionamientoId,
  controlador,
  alCerrar,
}: Omit<DialogoVinculacionControladorProps, 'controlador'> & { controlador: ControladorInstalado }) {
  const { t } = useTranslation(['instalacion', 'comun'])
  const vinculacion = usePedirCodigoVinculacionControlador(fraccionamientoId)
  const [resultado, setResultado] = useState<CodigoVinculacionControladorRespuesta | null>(null)
  const formulario = useForm<DatosCodigoVinculacionControlador>({
    resolver: zodResolver(esquemaCodigoVinculacionControlador),
    defaultValues: { codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, vinculacion, OPCIONES_ERRORES)

  function enviar(datos: DatosCodigoVinculacionControlador) {
    if (vinculacion.isPending) return
    vinculacion.mutate(
      { controladorId: controlador.id, datos },
      {
        onSuccess: (respuesta) => {
          setResultado(respuesta)
        },
      },
    )
  }

  function solicitarOtro() {
    setResultado(null)
    vinculacion.reset()
    formulario.reset({ codigo: '' })
  }

  if (resultado) {
    return (
      <div className="flex flex-col gap-4">
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">
            {t('instalacion:vinculacionControlador.titulo', { serie: controlador.numeroSerie })}
          </DialogTitle>
          <DialogDescription>{t('instalacion:vinculacionControlador.descripcion')}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-3 rounded-xl border border-borde bg-fondo p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-texto-suave">
              {t('instalacion:vinculacionControlador.codigoEtiqueta')}
            </span>
            <CuentaRegresivaVinculacion key={resultado.venceEn} venceEn={resultado.venceEn} />
          </div>
          <TooltipProvider>
            <ValorCopiable
              texto={resultado.codigo}
              que={t('instalacion:vinculacionControlador.copiarQue')}
              className="cifras font-mono text-sm"
            />
          </TooltipProvider>
        </div>

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={solicitarOtro}>
            {t('instalacion:vinculacionControlador.pedirOtro')}
          </Button>
          <Button type="button" onClick={alCerrar}>
            {t('comun:acciones.cerrar')}
          </Button>
        </DialogFooter>
      </div>
    )
  }

  return (
    <FormularioDialogo
      titulo={t('instalacion:vinculacionControlador.titulo', { serie: controlador.numeroSerie })}
      descripcion={t('instalacion:vinculacionControlador.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('instalacion:vinculacionControlador.enviar')}
      cargando={vinculacion.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('instalacion:codigo.etiqueta')}
        ayuda={t('instalacion:codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
