import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useCerrarSesionesResidente } from '@/entities/soporte/hooks/use-soporte'
import {
  esquemaCierreSesionesResidente,
  MOTIVOS_SOPORTE_RESIDENTE,
  type DatosCierreSesionesResidente,
} from '@/entities/soporte/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosCierreSesionesResidente> = {
  fields: ['clave', 'texto', 'codigo'],
  fieldMap: { 'motivo.clave': 'clave', 'motivo.texto': 'texto' },
}

interface DialogoCerrarSesionesProps {
  fraccionamientoId: string
  residenteId: string | null
  abierto: boolean
  alCerrar: () => void
  alCompletar?: () => void
}

/** Diálogo para cerrar las sesiones de las aplicaciones de un residente (acción crítica). */
export function DialogoCerrarSesiones({
  fraccionamientoId,
  residenteId,
  abierto,
  alCerrar,
  alCompletar,
}: DialogoCerrarSesionesProps) {
  return (
    <Dialog open={abierto && residenteId !== null} onOpenChange={(sigue) => !sigue && alCerrar()}>
      <DialogContent>
        {abierto && residenteId ? (
          <FormularioCerrarSesiones
            fraccionamientoId={fraccionamientoId}
            residenteId={residenteId}
            alCerrar={alCerrar}
            alCompletar={alCompletar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioCerrarSesiones({
  fraccionamientoId,
  residenteId,
  alCerrar,
  alCompletar,
}: {
  fraccionamientoId: string
  residenteId: string
  alCerrar: () => void
  alCompletar?: () => void
}) {
  const { t } = useTranslation('soporte')
  const mutacion = useCerrarSesionesResidente()
  const formulario = useForm<DatosCierreSesionesResidente>({
    resolver: zodResolver(esquemaCierreSesionesResidente),
    defaultValues: {
      clave: MOTIVOS_SOPORTE_RESIDENTE[0],
      texto: '',
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES)

  function enviar(datos: DatosCierreSesionesResidente) {
    if (mutacion.isPending) return
    mutacion.mutate(
      { fraccionamientoId, residenteId, datos },
      {
        onSuccess: () => {
          toast.success(t('cerrarSesiones.toastTitulo'))
          alCompletar?.()
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('cerrarSesiones.titulo')}
      descripcion={t('cerrarSesiones.descripcion')}
      aviso={<Alert tone="alert">{t('cerrarSesiones.aviso')}</Alert>}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('cerrarSesiones.enviar')}
      varianteEnviar="peligro"
      cargando={mutacion.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Controller
        control={formulario.control}
        name="clave"
        render={({ field }) => (
          <Campo
            id="cierre-residente-motivo-clave"
            etiqueta={t('cerrarSesiones.motivoClave')}
            error={errors.clave?.message}
            requerido
          >
            <Select name={field.name} value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="cierre-residente-motivo-clave" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MOTIVOS_SOPORTE_RESIDENTE.map((clave) => (
                  <SelectItem key={clave} value={clave}>
                    {t(`motivos.${clave}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />

      <Campo
        id="cierre-residente-motivo-texto"
        etiqueta={t('cerrarSesiones.motivoTexto')}
        ayuda={t('cerrarSesiones.motivoTextoAyuda')}
        error={errors.texto?.message}
        requerido
      >
        <Textarea
          id="cierre-residente-motivo-texto"
          rows={3}
          maxLength={500}
          {...formulario.register('texto')}
        />
      </Campo>

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
