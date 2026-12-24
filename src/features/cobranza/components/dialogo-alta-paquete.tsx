import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeAltaPaquete } from '@/entities/catalogo/hooks/use-catalogo'
import { esquemaAltaPaquete, type DatosAltaPaquete } from '@/entities/catalogo/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaPaquete> = {
  fields: ['nombre', 'precio', 'codigo'],
  fieldMap: { precioEnCentavos: 'precio' },
}

interface DialogoAltaPaqueteProps {
  abierto: boolean
  alCerrar: () => void
}

/** Diálogo para dar de alta un paquete en el catálogo. */
export function DialogoAltaPaquete({ abierto, alCerrar }: DialogoAltaPaqueteProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>{abierto ? <FormularioAltaPaquete alCerrar={alCerrar} /> : null}</DialogContent>
    </Dialog>
  )
}

function FormularioAltaPaquete({ alCerrar }: Pick<DialogoAltaPaqueteProps, 'alCerrar'>) {
  const { t } = useTranslation('cobranza')
  const alta = useDarDeAltaPaquete()
  const formulario = useForm<DatosAltaPaquete>({
    resolver: zodResolver(esquemaAltaPaquete),
    defaultValues: { nombre: '', precio: '', codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, OPCIONES_ERRORES)

  function enviar(datos: DatosAltaPaquete) {
    if (alta.isPending) return
    alta.mutate(datos, {
      onSuccess: (paquete) => {
        toast.success(t('paquetes.alta.toastTitulo', { nombre: paquete.nombre }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('paquetes.alta.titulo')}
      descripcion={t('paquetes.alta.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('paquetes.alta.enviar')}
      cargando={alta.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Campo
        id="alta-paquete-nombre"
        etiqueta={t('paquetes.alta.nombre')}
        error={errors.nombre?.message}
        requerido
      >
        <Input
          id="alta-paquete-nombre"
          maxLength={100}
          autoComplete="off"
          {...formulario.register('nombre')}
        />
      </Campo>

      <Campo
        id="alta-paquete-precio"
        etiqueta={t('paquetes.alta.precio')}
        ayuda={t('paquetes.alta.precioAyuda')}
        error={errors.precio?.message}
        requerido
      >
        <Input
          id="alta-paquete-precio"
          inputMode="decimal"
          autoComplete="off"
          {...formulario.register('precio')}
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
