import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeAltaCaseta } from '@/entities/instalacion/hooks/use-instalacion'
import { esquemaAltaCaseta, TIPOS_RED_CASETA, type DatosAltaCaseta } from '@/entities/instalacion/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaCaseta> = {
  fields: ['nombre', 'tipoRed', 'codigo'],
}

interface DialogoAltaCasetaProps {
  fraccionamientoId: string
  abierto: boolean
  alCerrar: () => void
}

/** Diálogo para dar de alta una caseta nueva en el fraccionamiento. */
export function DialogoAltaCaseta({ fraccionamientoId, abierto, alCerrar }: DialogoAltaCasetaProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? <FormularioAltaCaseta fraccionamientoId={fraccionamientoId} alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioAltaCaseta({
  fraccionamientoId,
  alCerrar,
}: Pick<DialogoAltaCasetaProps, 'fraccionamientoId' | 'alCerrar'>) {
  const { t } = useTranslation('instalacion')
  const alta = useDarDeAltaCaseta(fraccionamientoId)
  const formulario = useForm<DatosAltaCaseta>({
    resolver: zodResolver(esquemaAltaCaseta),
    defaultValues: {
      nombre: '',
      tipoRed: TIPOS_RED_CASETA[0],
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, OPCIONES_ERRORES)

  function enviar(datos: DatosAltaCaseta) {
    if (alta.isPending) return
    alta.mutate(datos, {
      onSuccess: (respuesta) => {
        toast.success(t('altaCaseta.toastTitulo', { nombre: respuesta.nombre }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('altaCaseta.titulo')}
      descripcion={t('altaCaseta.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('altaCaseta.enviar')}
      cargando={alta.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Campo
        id="alta-caseta-nombre"
        etiqueta={t('altaCaseta.nombre')}
        error={errors.nombre?.message}
        requerido
      >
        <Input
          id="alta-caseta-nombre"
          maxLength={100}
          autoComplete="off"
          {...formulario.register('nombre')}
        />
      </Campo>

      <Controller
        control={formulario.control}
        name="tipoRed"
        render={({ field }) => (
          <Campo
            id="alta-caseta-tipo-red"
            etiqueta={t('altaCaseta.tipoRed')}
            error={errors.tipoRed?.message}
            requerido
          >
            <Select name={field.name} value={field.value} onValueChange={field.onChange}>
              <SelectTrigger id="alta-caseta-tipo-red" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {TIPOS_RED_CASETA.map((tipoRed) => (
                  <SelectItem key={tipoRed} value={tipoRed}>
                    {t(`tipoRed.${tipoRed}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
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
