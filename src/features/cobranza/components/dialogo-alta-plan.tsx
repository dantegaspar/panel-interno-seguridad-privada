import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeAltaPlan } from '@/entities/catalogo/hooks/use-catalogo'
import { esquemaAltaPlan, type DatosAltaPlan } from '@/entities/catalogo/types'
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

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaPlan> = {
  fields: [
    'nombre',
    'minimoFraccionamientos',
    'maximoFraccionamientos',
    'precio',
    'incluyeGuardias',
    'codigo',
  ],
  fieldMap: { precioEnCentavos: 'precio' },
}

interface DialogoAltaPlanProps {
  abierto: boolean
  alCerrar: () => void
}

/** Diálogo para dar de alta un plan en el catálogo. */
export function DialogoAltaPlan({ abierto, alCerrar }: DialogoAltaPlanProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>{abierto ? <FormularioAltaPlan alCerrar={alCerrar} /> : null}</DialogContent>
    </Dialog>
  )
}

function FormularioAltaPlan({ alCerrar }: Pick<DialogoAltaPlanProps, 'alCerrar'>) {
  const { t } = useTranslation('cobranza')
  const alta = useDarDeAltaPlan()
  const formulario = useForm<DatosAltaPlan>({
    resolver: zodResolver(esquemaAltaPlan),
    defaultValues: {
      nombre: '',
      minimoFraccionamientos: '',
      maximoFraccionamientos: '',
      precio: '',
      incluyeGuardias: false,
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, OPCIONES_ERRORES)

  function enviar(datos: DatosAltaPlan) {
    if (alta.isPending) return
    alta.mutate(datos, {
      onSuccess: (plan) => {
        toast.success(t('planes.alta.toastTitulo', { nombre: plan.nombre }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('planes.alta.titulo')}
      descripcion={t('planes.alta.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('planes.alta.enviar')}
      cargando={alta.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Campo
        id="alta-plan-nombre"
        etiqueta={t('planes.alta.nombre')}
        error={errors.nombre?.message}
        requerido
      >
        <Input id="alta-plan-nombre" maxLength={100} autoComplete="off" {...formulario.register('nombre')} />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="alta-plan-minimo"
          etiqueta={t('planes.alta.minimo')}
          error={errors.minimoFraccionamientos?.message}
          requerido
        >
          <Input
            id="alta-plan-minimo"
            inputMode="numeric"
            autoComplete="off"
            {...formulario.register('minimoFraccionamientos')}
          />
        </Campo>
        <Campo
          id="alta-plan-maximo"
          etiqueta={t('planes.alta.maximo')}
          ayuda={t('planes.alta.maximoAyuda')}
          error={errors.maximoFraccionamientos?.message}
        >
          <Input
            id="alta-plan-maximo"
            inputMode="numeric"
            autoComplete="off"
            {...formulario.register('maximoFraccionamientos')}
          />
        </Campo>
      </div>

      <Campo
        id="alta-plan-precio"
        etiqueta={t('planes.alta.precio')}
        ayuda={t('planes.alta.precioAyuda')}
        error={errors.precio?.message}
        requerido
      >
        <Input
          id="alta-plan-precio"
          inputMode="decimal"
          autoComplete="off"
          {...formulario.register('precio')}
        />
      </Campo>

      <Controller
        control={formulario.control}
        name="incluyeGuardias"
        render={({ field }) => (
          <div className="flex items-center gap-2.5">
            <Checkbox
              id="alta-plan-guardias"
              checked={field.value}
              onCheckedChange={(valor) => field.onChange(valor === true)}
            />
            <Label htmlFor="alta-plan-guardias" className="cursor-pointer font-normal">
              {t('planes.alta.incluyeGuardias')}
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
