import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeAltaAdministrador } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import {
  esquemaAltaAdministrador,
  type DatosAltaAdministrador,
} from '@/entities/fraccionamiento-empresa/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaAdministrador> = {
  fields: ['nombre', 'correo', 'telefono', 'puedeGestionarListaRestringida', 'codigo'],
}

interface DialogoAltaAdministradorProps {
  fraccionamientoId: string
  abierto: boolean
  alCerrar: () => void
}

/** Diálogo para dar de alta al primer administrador de un fraccionamiento sin administración vigente. */
export function DialogoAltaAdministrador({
  fraccionamientoId,
  abierto,
  alCerrar,
}: DialogoAltaAdministradorProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? <FormularioAlta fraccionamientoId={fraccionamientoId} alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioAlta({
  fraccionamientoId,
  alCerrar,
}: Pick<DialogoAltaAdministradorProps, 'fraccionamientoId' | 'alCerrar'>) {
  const { t } = useTranslation('fraccionamientos')
  const alta = useDarDeAltaAdministrador(fraccionamientoId)
  const formulario = useForm<DatosAltaAdministrador>({
    resolver: zodResolver(esquemaAltaAdministrador),
    defaultValues: {
      nombre: '',
      correo: '',
      telefono: '',
      puedeGestionarListaRestringida: true,
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, OPCIONES_ERRORES)

  function enviar(datos: DatosAltaAdministrador) {
    if (alta.isPending) return
    alta.mutate(datos, {
      onSuccess: (respuesta) => {
        if (respuesta.correoEnviado) {
          toast.success(t('altaAdministrador.toastEnviado', { nombre: datos.nombre.trim() }), {
            description: t('altaAdministrador.toastEnviadoDetalle', { correo: datos.correo.trim() }),
          })
        } else {
          toast.warning(t('altaAdministrador.toastSinCorreo'), {
            description: t('altaAdministrador.toastSinCorreoDetalle', { correo: datos.correo.trim() }),
          })
        }
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('altaAdministrador.titulo')}
      descripcion={t('altaAdministrador.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('altaAdministrador.enviar')}
      cargando={alta.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Campo
        id="alta-admin-nombre"
        etiqueta={t('altaAdministrador.nombre')}
        error={errors.nombre?.message}
        requerido
      >
        <Input id="alta-admin-nombre" autoComplete="off" {...formulario.register('nombre')} />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="alta-admin-correo"
          etiqueta={t('altaAdministrador.correo')}
          error={errors.correo?.message}
          requerido
        >
          <Input
            id="alta-admin-correo"
            type="email"
            autoComplete="off"
            spellCheck={false}
            {...formulario.register('correo')}
          />
        </Campo>
        <Campo
          id="alta-admin-telefono"
          etiqueta={t('altaAdministrador.telefono')}
          ayuda={t('altaAdministrador.telefonoAyuda')}
          error={errors.telefono?.message}
          requerido
        >
          <Input
            id="alta-admin-telefono"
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
        name="puedeGestionarListaRestringida"
        render={({ field }) => (
          <div className="flex items-center gap-2.5">
            <Checkbox
              id="alta-admin-lista-restringida"
              checked={field.value}
              onCheckedChange={(valor) => field.onChange(valor === true)}
            />
            <Label htmlFor="alta-admin-lista-restringida" className="cursor-pointer font-normal">
              {t('altaAdministrador.listaRestringida')}
            </Label>
          </div>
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
