import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'

import { usePedirCodigoVinculacionTablet } from '@/entities/instalacion/hooks/use-instalacion'
import {
  esquemaCodigoVinculacionTablet,
  type CasetaInstalada,
  type CodigoVinculacionTabletRespuesta,
  type DatosCodigoVinculacionTablet,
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
import { Input } from '@/components/ui/input'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { ValorCopiable } from '@/components/patterns/copiar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

import { CuentaRegresivaVinculacion } from './cuenta-regresiva-vinculacion'
import { QrVinculacion } from './qr-vinculacion'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosCodigoVinculacionTablet> = {
  fields: ['nombre', 'codigo'],
}

interface DialogoVinculacionTabletProps {
  fraccionamientoId: string
  caseta: CasetaInstalada | null
  alCerrar: () => void
}

/**
 * Diálogo para pedir un código de vinculación de tablet y mostrarlo como QR y texto copiable.
 * El código vive solo en estado local y desaparece al cerrar el diálogo.
 */
export function DialogoVinculacionTablet({
  fraccionamientoId,
  caseta,
  alCerrar,
}: DialogoVinculacionTabletProps) {
  return (
    <Dialog open={caseta !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {caseta ? (
          <ContenidoVinculacionTablet
            fraccionamientoId={fraccionamientoId}
            caseta={caseta}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function ContenidoVinculacionTablet({
  fraccionamientoId,
  caseta,
  alCerrar,
}: Omit<DialogoVinculacionTabletProps, 'caseta'> & { caseta: CasetaInstalada }) {
  const { t } = useTranslation(['instalacion', 'comun'])
  const vinculacion = usePedirCodigoVinculacionTablet(fraccionamientoId)
  const [resultado, setResultado] = useState<CodigoVinculacionTabletRespuesta | null>(null)
  const formulario = useForm<DatosCodigoVinculacionTablet>({
    resolver: zodResolver(esquemaCodigoVinculacionTablet),
    defaultValues: { nombre: '', codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, vinculacion, OPCIONES_ERRORES)

  function enviar(datos: DatosCodigoVinculacionTablet) {
    if (vinculacion.isPending) return
    vinculacion.mutate(
      { casetaId: caseta.id, datos },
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
    formulario.reset({ nombre: formulario.getValues('nombre'), codigo: '' })
  }

  if (resultado) {
    return (
      <div className="flex flex-col gap-4">
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">
            {t('instalacion:vinculacionTablet.titulo', { caseta: caseta.nombre })}
          </DialogTitle>
          <DialogDescription>{t('instalacion:vinculacionTablet.instruccion')}</DialogDescription>
        </DialogHeader>

        <div className="flex flex-col items-center gap-3 rounded-xl border border-borde bg-fondo p-4">
          <QrVinculacion valor={resultado.codigo} etiqueta={t('instalacion:vinculacionTablet.qrEtiqueta')} />
          <CuentaRegresivaVinculacion key={resultado.expiraEn} venceEn={resultado.expiraEn} />
        </div>

        <div className="flex flex-col gap-1">
          <span className="text-xs font-medium text-texto-suave">
            {t('instalacion:vinculacionTablet.codigoEtiqueta')}
          </span>
          <TooltipProvider>
            <ValorCopiable
              texto={resultado.codigo}
              que={t('instalacion:vinculacionTablet.copiarQue')}
              className="cifras font-mono text-sm"
            />
          </TooltipProvider>
        </div>

        <DialogFooter>
          <Button type="button" variant="secondary" onClick={solicitarOtro}>
            {t('instalacion:vinculacionTablet.pedirOtro')}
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
      titulo={t('instalacion:vinculacionTablet.titulo', { caseta: caseta.nombre })}
      descripcion={t('instalacion:vinculacionTablet.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('instalacion:vinculacionTablet.enviar')}
      cargando={vinculacion.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Campo
        id="vinculacion-tablet-nombre"
        etiqueta={t('instalacion:vinculacionTablet.nombre')}
        error={errors.nombre?.message}
        requerido
      >
        <Input
          id="vinculacion-tablet-nombre"
          maxLength={60}
          autoComplete="off"
          {...formulario.register('nombre')}
        />
      </Campo>

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('instalacion:codigo.etiqueta')}
        ayuda={t('instalacion:codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
