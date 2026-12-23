import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeBajaAdministrador } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import {
  esquemaBajaAdministrador,
  MOTIVOS_BAJA_ADMINISTRADOR,
  type AdministradorFraccionamiento,
  type DatosBajaAdministrador,
} from '@/entities/fraccionamiento-empresa/types'
import { ApiError, getErrorMessage } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { applyApiFieldErrors, getGeneralApiErrors, type ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { NativeSelect, Textarea } from '@/components/ui/input'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosBajaAdministrador> = {
  fields: ['clave', 'texto', 'codigo'],
  fieldMap: { 'motivo.clave': 'clave', 'motivo.texto': 'texto' },
}

function esCodigoInvalido(error: unknown): boolean {
  return error instanceof ApiError && error.slug === 'codigo-invalido'
}

interface DialogoBajaAdministradorProps {
  fraccionamientoId: string
  administrador: AdministradorFraccionamiento | null
  esUltimo: boolean
  alCerrar: () => void
}

/** Diálogo para dar de baja a un administrador vigente, con aviso si es el último. */
export function DialogoBajaAdministrador({
  fraccionamientoId,
  administrador,
  esUltimo,
  alCerrar,
}: DialogoBajaAdministradorProps) {
  return (
    <Dialog open={administrador !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {administrador ? (
          <FormularioBaja
            fraccionamientoId={fraccionamientoId}
            administrador={administrador}
            esUltimo={esUltimo}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioBaja({
  fraccionamientoId,
  administrador,
  esUltimo,
  alCerrar,
}: Omit<DialogoBajaAdministradorProps, 'administrador'> & {
  administrador: AdministradorFraccionamiento
}) {
  const { t } = useTranslation('fraccionamientos')
  const baja = useDarDeBajaAdministrador(fraccionamientoId)
  const nombreVisible = administrador.nombre ?? administrador.correo ?? t('sinNombre')
  const formulario = useForm<DatosBajaAdministrador>({
    resolver: zodResolver(esquemaBajaAdministrador),
    defaultValues: {
      clave: MOTIVOS_BAJA_ADMINISTRADOR[0],
      texto: '',
      codigo: '',
    },
  })
  const { errors } = formulario.formState

  function enviar(datos: DatosBajaAdministrador) {
    if (baja.isPending) return
    baja.mutate(
      { administradorId: administrador.id, datos },
      {
        onSuccess: () => {
          toast.success(t('bajaAdministrador.toastTitulo', { nombre: nombreVisible }))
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
      },
    )
  }

  const errorGeneral = esCodigoInvalido(baja.error)
    ? ''
    : getGeneralApiErrors(baja.error, OPCIONES_ERRORES).join('\n')

  return (
    <FormularioDialogo
      titulo={t('bajaAdministrador.titulo', { nombre: nombreVisible })}
      descripcion={t('bajaAdministrador.descripcion')}
      aviso={esUltimo ? <Alert tone="alert">{t('bajaAdministrador.avisoUltimo')}</Alert> : null}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('bajaAdministrador.enviar')}
      varianteEnviar="peligro"
      cargando={baja.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Campo
        id="baja-admin-motivo-clave"
        etiqueta={t('bajaAdministrador.motivoClave')}
        error={errors.clave?.message}
        requerido
      >
        <NativeSelect id="baja-admin-motivo-clave" {...formulario.register('clave')}>
          {MOTIVOS_BAJA_ADMINISTRADOR.map((clave) => (
            <option key={clave} value={clave}>
              {t(`bajaAdministrador.motivos.${clave}`)}
            </option>
          ))}
        </NativeSelect>
      </Campo>

      <Campo
        id="baja-admin-motivo-texto"
        etiqueta={t('bajaAdministrador.motivoTexto')}
        ayuda={t('bajaAdministrador.motivoTextoAyuda')}
        error={errors.texto?.message}
        requerido
      >
        <Textarea id="baja-admin-motivo-texto" rows={3} maxLength={500} {...formulario.register('texto')} />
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
