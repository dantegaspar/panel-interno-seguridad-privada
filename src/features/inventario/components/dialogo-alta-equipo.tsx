import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeAltaEquipo } from '@/entities/equipo/hooks/use-equipo'
import { esquemaAltaEquipo, TIPOS_EQUIPO, type DatosAltaEquipo } from '@/entities/equipo/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaEquipo> = {
  fields: ['tipo', 'modelo', 'numeroSerie', 'costoPesos', 'finGarantia', 'codigo'],
  fieldMap: { costoEnCentavos: 'costoPesos' },
}

interface DialogoAltaEquipoProps {
  abierto: boolean
  alCerrar: () => void
}

/** Diálogo para dar de alta un equipo nuevo en almacén. */
export function DialogoAltaEquipo({ abierto, alCerrar }: DialogoAltaEquipoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>{abierto ? <FormularioAltaEquipo alCerrar={alCerrar} /> : null}</DialogContent>
    </Dialog>
  )
}

function FormularioAltaEquipo({ alCerrar }: { alCerrar: () => void }) {
  const { t } = useTranslation('inventario')
  const alta = useDarDeAltaEquipo()
  const formulario = useForm<DatosAltaEquipo>({
    resolver: zodResolver(esquemaAltaEquipo),
    defaultValues: {
      tipo: TIPOS_EQUIPO[0],
      modelo: '',
      numeroSerie: '',
      costoPesos: '',
      finGarantia: '',
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, OPCIONES_ERRORES)

  function enviar(datos: DatosAltaEquipo) {
    if (alta.isPending) return
    alta.mutate(datos, {
      onSuccess: (equipo) => {
        toast.success(t('altaEquipo.toastTitulo', { serie: equipo.numeroSerie }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('altaEquipo.titulo')}
      descripcion={t('altaEquipo.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('altaEquipo.enviar')}
      cargando={alta.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <Controller
          control={formulario.control}
          name="tipo"
          render={({ field }) => (
            <Campo
              id="alta-equipo-tipo"
              etiqueta={t('altaEquipo.tipo')}
              error={errors.tipo?.message}
              requerido
            >
              <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="alta-equipo-tipo" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_EQUIPO.map((tipo) => (
                    <SelectItem key={tipo} value={tipo}>
                      {t(`tipo.${tipo}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
        />

        <Campo
          id="alta-equipo-modelo"
          etiqueta={t('altaEquipo.modelo')}
          error={errors.modelo?.message}
          requerido
        >
          <Input
            id="alta-equipo-modelo"
            maxLength={100}
            autoComplete="off"
            {...formulario.register('modelo')}
          />
        </Campo>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="alta-equipo-serie"
          etiqueta={t('altaEquipo.numeroSerie')}
          ayuda={t('altaEquipo.numeroSerieAyuda')}
          error={errors.numeroSerie?.message}
          requerido
        >
          <Input
            id="alta-equipo-serie"
            maxLength={100}
            autoComplete="off"
            spellCheck={false}
            {...formulario.register('numeroSerie')}
          />
        </Campo>

        <Campo
          id="alta-equipo-costo"
          etiqueta={t('altaEquipo.costo')}
          ayuda={t('altaEquipo.costoAyuda')}
          error={errors.costoPesos?.message}
          requerido
        >
          <Input
            id="alta-equipo-costo"
            inputMode="decimal"
            autoComplete="off"
            {...formulario.register('costoPesos')}
          />
        </Campo>
      </div>

      <Campo
        id="alta-equipo-garantia"
        etiqueta={t('altaEquipo.finGarantia')}
        ayuda={t('altaEquipo.finGarantiaAyuda')}
        error={errors.finGarantia?.message}
      >
        <Input id="alta-equipo-garantia" type="date" {...formulario.register('finGarantia')} />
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
