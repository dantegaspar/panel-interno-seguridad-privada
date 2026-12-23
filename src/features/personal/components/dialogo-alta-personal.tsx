import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeAltaPersonal } from '@/entities/personal/hooks/use-personal'
import {
  esquemaAltaPersonal,
  type DatosAltaPersonal,
  type RespuestaAltaPersonal,
} from '@/entities/personal/types'
import { ApiError, getErrorMessage } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { applyApiFieldErrors, getGeneralApiErrors, type ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

import { SelectorPapeles } from './selector-papeles'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaPersonal> = {
  fields: ['nombre', 'correo', 'telefono', 'papeles', 'codigo'],
}

function esCodigoInvalido(error: unknown): boolean {
  return error instanceof ApiError && error.slug === 'codigo-invalido'
}

interface DialogoAltaPersonalProps {
  abierto: boolean
  alCerrar: () => void
}

/** Diálogo para dar de alta a una persona en el personal de la empresa. */
export function DialogoAltaPersonal({ abierto, alCerrar }: DialogoAltaPersonalProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>{abierto ? <FormularioAltaPersonal alCerrar={alCerrar} /> : null}</DialogContent>
    </Dialog>
  )
}

function notificarAlta(
  respuesta: RespuestaAltaPersonal,
  nombre: string,
  correo: string,
  t: ReturnType<typeof useTranslation<'personal'>>['t'],
) {
  if (respuesta.correoEnviado) {
    const detalle = respuesta.yaTieneContrasena
      ? t('alta.toastAvisoEnviado', { correo })
      : t('alta.toastEnlaceEnviado', { correo })
    toast.success(t('alta.toastTitulo', { nombre }), { description: detalle })
    return
  }
  const detalle = respuesta.yaTieneContrasena
    ? t('alta.toastAvisoNoEnviado', { correo })
    : t('alta.toastEnlaceNoEnviado', { correo })
  toast.warning(t('alta.toastSinCorreoTitulo'), { description: detalle })
}

function FormularioAltaPersonal({ alCerrar }: Pick<DialogoAltaPersonalProps, 'alCerrar'>) {
  const { t } = useTranslation('personal')
  const alta = useDarDeAltaPersonal()
  const formulario = useForm<DatosAltaPersonal>({
    resolver: zodResolver(esquemaAltaPersonal),
    defaultValues: { nombre: '', correo: '', telefono: '', papeles: [], codigo: '' },
  })
  const { errors } = formulario.formState

  function enviar(datos: DatosAltaPersonal) {
    if (alta.isPending) return
    alta.mutate(datos, {
      onSuccess: (respuesta) => {
        notificarAlta(respuesta, datos.nombre.trim(), datos.correo.trim(), t)
        alCerrar()
      },
      onError: (error) => {
        // El código sirve una sola vez: se vacía antes de fijar los errores para no borrar el suyo.
        formulario.resetField('codigo')
        if (esCodigoInvalido(error)) {
          formulario.setError('codigo', { message: getErrorMessage(error) })
          formulario.setFocus('codigo')
          return
        }
        applyApiFieldErrors(error, formulario.setError, OPCIONES_ERRORES)
        formulario.setFocus('codigo')
      },
    })
  }

  const errorGeneral = esCodigoInvalido(alta.error)
    ? ''
    : getGeneralApiErrors(alta.error, OPCIONES_ERRORES).join('\n')

  return (
    <FormularioDialogo
      titulo={t('alta.titulo')}
      descripcion={t('alta.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('alta.enviar')}
      cargando={alta.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Campo id="alta-personal-nombre" etiqueta={t('alta.nombre')} error={errors.nombre?.message} requerido>
        <Input id="alta-personal-nombre" autoComplete="off" {...formulario.register('nombre')} />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo id="alta-personal-correo" etiqueta={t('alta.correo')} error={errors.correo?.message} requerido>
          <Input
            id="alta-personal-correo"
            type="email"
            autoComplete="off"
            spellCheck={false}
            {...formulario.register('correo')}
          />
        </Campo>
        <Campo
          id="alta-personal-telefono"
          etiqueta={t('alta.telefono')}
          ayuda={t('alta.telefonoAyuda')}
          error={errors.telefono?.message}
          requerido
        >
          <Input
            id="alta-personal-telefono"
            type="tel"
            inputMode="numeric"
            maxLength={10}
            autoComplete="off"
            {...formulario.register('telefono')}
          />
        </Campo>
      </div>

      <Controller
        control={formulario.control}
        name="papeles"
        render={({ field }) => (
          <SelectorPapeles
            idPrefijo="alta-personal-papel"
            etiqueta={t('alta.papeles')}
            ayuda={t('alta.papelesAyuda')}
            error={errors.papeles?.message}
            seleccionados={field.value}
            alCambiar={field.onChange}
          />
        )}
      />

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
