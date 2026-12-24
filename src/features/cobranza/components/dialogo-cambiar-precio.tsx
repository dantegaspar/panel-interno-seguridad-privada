import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useCambiarPrecioPaquete, useCambiarPrecioPlan } from '@/entities/catalogo/hooks/use-catalogo'
import {
  centavosAPesosTexto,
  esquemaCambiarPrecio,
  pesosACentavos,
  type DatosCambiarPrecio,
  type PaqueteCatalogo,
  type PlanCatalogo,
} from '@/entities/catalogo/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { formatCurrency } from '@/utils/format'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

export type ObjetivoCambioPrecio =
  { tipo: 'plan'; item: PlanCatalogo } | { tipo: 'paquete'; item: PaqueteCatalogo }

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosCambiarPrecio> = {
  fields: ['precio', 'codigo'],
  fieldMap: { precioEnCentavos: 'precio' },
}

interface DialogoCambiarPrecioProps {
  objetivo: ObjetivoCambioPrecio | null
  alCerrar: () => void
}

/** Diálogo compartido para cambiar el precio vigente de un plan o de un paquete del catálogo. */
export function DialogoCambiarPrecio({ objetivo, alCerrar }: DialogoCambiarPrecioProps) {
  return (
    <Dialog open={objetivo !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {objetivo ? <FormularioCambiarPrecio objetivo={objetivo} alCerrar={alCerrar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioCambiarPrecio({
  objetivo,
  alCerrar,
}: {
  objetivo: ObjetivoCambioPrecio
  alCerrar: () => void
}) {
  const { t } = useTranslation('cobranza')
  const cambiarPlan = useCambiarPrecioPlan()
  const cambiarPaquete = useCambiarPrecioPaquete()
  const mutacion = objetivo.tipo === 'plan' ? cambiarPlan : cambiarPaquete
  const prefijo = objetivo.tipo === 'plan' ? 'planes.editarPrecio' : 'paquetes.editarPrecio'
  const precioActual = objetivo.item.precioVigente.precioEnCentavos

  const formulario = useForm<DatosCambiarPrecio>({
    resolver: zodResolver(esquemaCambiarPrecio),
    defaultValues: {
      precio: centavosAPesosTexto(precioActual),
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, mutacion, OPCIONES_ERRORES)

  function enviar(datos: DatosCambiarPrecio) {
    if (mutacion.isPending) return
    const nuevoCentavos = pesosACentavos(datos.precio)
    if (nuevoCentavos === precioActual) {
      formulario.setError('precio', { message: t(`${prefijo}.sinCambios`) })
      formulario.setFocus('precio')
      return
    }
    if (objetivo.tipo === 'plan') {
      cambiarPlan.mutate(
        { planId: objetivo.item.id, datos },
        {
          onSuccess: (plan) => {
            toast.success(t('planes.editarPrecio.toastTitulo', { nombre: plan.nombre }))
            alCerrar()
          },
        },
      )
      return
    }
    cambiarPaquete.mutate(
      { paqueteId: objetivo.item.id, datos },
      {
        onSuccess: (paquete) => {
          toast.success(t('paquetes.editarPrecio.toastTitulo', { nombre: paquete.nombre }))
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t(`${prefijo}.titulo`, { nombre: objetivo.item.nombre })}
      descripcion={t(`${prefijo}.descripcion`)}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t(`${prefijo}.enviar`)}
      cargando={mutacion.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Campo
        id="cambiar-precio-monto"
        etiqueta={t(`${prefijo}.precio`)}
        ayuda={t(`${prefijo}.precioActual`, { precio: formatCurrency(precioActual / 100) })}
        error={errors.precio?.message}
        requerido
      >
        <Input
          id="cambiar-precio-monto"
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
