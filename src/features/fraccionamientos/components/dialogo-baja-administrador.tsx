import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeBajaAdministrador } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import {
  esquemaBajaAdministrador,
  MOTIVOS_BAJA_ADMINISTRADOR,
  type AdministradorFraccionamiento,
  type DatosBajaAdministrador,
} from '@/entities/fraccionamiento-empresa/types'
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

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosBajaAdministrador> = {
  fields: ['clave', 'texto', 'codigo'],
  fieldMap: { 'motivo.clave': 'clave', 'motivo.texto': 'texto' },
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
  const errorGeneral = useErroresFormularioCodigo(formulario, baja, OPCIONES_ERRORES)

  function enviar(datos: DatosBajaAdministrador) {
    if (baja.isPending) return
    baja.mutate(
      { administradorId: administrador.id, datos },
      {
        onSuccess: () => {
          toast.success(t('bajaAdministrador.toastTitulo', { nombre: nombreVisible }))
          alCerrar()
        },
      },
    )
  }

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
      <Controller
        control={formulario.control}
        name="clave"
        render={({ field }) => (
          <Campo
            id="baja-admin-motivo-clave"
            etiqueta={t('bajaAdministrador.motivoClave')}
            error={errors.clave?.message}
            requerido
          >
            <Select name={field.name} value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="baja-admin-motivo-clave" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MOTIVOS_BAJA_ADMINISTRADOR.map((clave) => (
                  <SelectItem key={clave} value={clave}>
                    {t(`bajaAdministrador.motivos.${clave}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />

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
