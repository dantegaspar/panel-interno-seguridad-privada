import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeBajaCentinela } from '@/entities/instalacion/hooks/use-instalacion'
import {
  esquemaBajaCentinela,
  type CentinelaInstalado,
  type DatosBajaCentinela,
} from '@/entities/instalacion/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosBajaCentinela> = {
  fields: ['codigo'],
}

interface DialogoBajaCentinelaProps {
  fraccionamientoId: string
  centinela: CentinelaInstalado | null
  alCerrar: () => void
}

/** Diálogo de confirmación para dar de baja un Centinela vigente con el código del autenticador. */
export function DialogoBajaCentinela({ fraccionamientoId, centinela, alCerrar }: DialogoBajaCentinelaProps) {
  return (
    <Dialog open={centinela !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {centinela ? (
          <FormularioBajaCentinela
            fraccionamientoId={fraccionamientoId}
            centinela={centinela}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioBajaCentinela({
  fraccionamientoId,
  centinela,
  alCerrar,
}: Omit<DialogoBajaCentinelaProps, 'centinela'> & { centinela: CentinelaInstalado }) {
  const { t } = useTranslation('instalacion')
  const baja = useDarDeBajaCentinela(fraccionamientoId)
  const formulario = useForm<DatosBajaCentinela>({
    resolver: zodResolver(esquemaBajaCentinela),
    defaultValues: { codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, baja, OPCIONES_ERRORES)

  function enviar(datos: DatosBajaCentinela) {
    if (baja.isPending) return
    baja.mutate(
      { centinelaId: centinela.id, datos },
      {
        onSuccess: () => {
          toast.success(t('centinelas.baja.toastTitulo', { nombre: centinela.nombre }))
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('centinelas.baja.titulo', { nombre: centinela.nombre })}
      descripcion={
        centinela.equipo
          ? t('centinelas.baja.descripcion', {
              modelo: centinela.equipo.modelo,
              serie: centinela.equipo.numeroSerie,
            })
          : t('centinelas.baja.descripcionSinEquipo')
      }
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('centinelas.baja.enviar')}
      varianteEnviar="peligro"
      cargando={baja.isPending}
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
