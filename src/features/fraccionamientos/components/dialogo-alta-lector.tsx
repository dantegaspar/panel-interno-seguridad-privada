import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useTodosLosEquiposFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useDarDeAltaLector } from '@/entities/instalacion/hooks/use-instalacion'
import { esquemaAltaLector, type CarrilInstalado, type DatosAltaLector } from '@/entities/instalacion/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  VALOR_SELECT_VACIO,
  valorDesdeSelect,
  valorParaSelect,
} from '@/components/ui/select'
import { CampoCodigoAutenticador } from '@/components/patterns/campo-codigo-autenticador'
import { EstadoCargandoLista, EstadoError } from '@/components/patterns/estados'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaLector> = {
  fields: ['equipoId', 'modelo', 'numeroPuerto', 'codigo'],
}

interface DialogoAltaLectorProps {
  fraccionamientoId: string
  carril: CarrilInstalado | null
  seriesEnUso: ReadonlySet<string>
  alCerrar: () => void
}

/** Diálogo para dar de alta un lector de tags en un carril vehicular con controlador y sin lector. */
export function DialogoAltaLector({
  fraccionamientoId,
  carril,
  seriesEnUso,
  alCerrar,
}: DialogoAltaLectorProps) {
  return (
    <Dialog open={carril !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {carril ? (
          <FormularioAltaLector
            fraccionamientoId={fraccionamientoId}
            carril={carril}
            seriesEnUso={seriesEnUso}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioAltaLector({
  fraccionamientoId,
  carril,
  seriesEnUso,
  alCerrar,
}: Omit<DialogoAltaLectorProps, 'carril'> & { carril: CarrilInstalado }) {
  const { t } = useTranslation('instalacion')
  const alta = useDarDeAltaLector(fraccionamientoId)
  const equipos = useTodosLosEquiposFraccionamiento(fraccionamientoId)
  const formulario = useForm<DatosAltaLector>({
    resolver: zodResolver(esquemaAltaLector),
    defaultValues: {
      equipoId: '',
      modelo: '',
      numeroPuerto: '1',
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, OPCIONES_ERRORES)

  const disponibles = (equipos.data ?? []).filter(
    (equipo) =>
      equipo.tipo === 'lector_tags' &&
      (equipo.estado === 'asignado' || equipo.estado === 'instalado') &&
      !seriesEnUso.has(equipo.numeroSerie),
  )

  function enviar(datos: DatosAltaLector) {
    if (alta.isPending) return
    alta.mutate(
      { carrilId: carril.id, datos },
      {
        onSuccess: (respuesta) => {
          toast.success(t('altaLector.toastTitulo', { modelo: respuesta.modelo }))
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('altaLector.titulo', { carril: carril.nombre })}
      descripcion={t('altaLector.descripcion')}
      aviso={
        equipos.isSuccess && disponibles.length === 0 ? (
          <Alert tone="info">{t('altaLector.sinEquipos')}</Alert>
        ) : null
      }
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('altaLector.enviar')}
      cargando={alta.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      {equipos.isPending ? <EstadoCargandoLista filas={2} derecha="cifra" /> : null}
      {equipos.isError ? (
        <EstadoError error={equipos.error} alReintentar={() => void equipos.refetch()} />
      ) : null}

      <Controller
        control={formulario.control}
        name="equipoId"
        render={({ field }) => (
          <Campo
            id="alta-lector-equipo"
            etiqueta={t('altaLector.equipo')}
            error={errors.equipoId?.message}
            requerido
          >
            <Select
              name={field.name}
              value={valorParaSelect(field.value)}
              disabled={!equipos.isSuccess || disponibles.length === 0}
              onValueChange={(valor) => {
                const elegidoId = valorDesdeSelect(valor)
                field.onChange(elegidoId)
                const equipo = disponibles.find((item) => item.id === elegidoId)
                if (equipo) {
                  formulario.setValue('modelo', equipo.modelo, { shouldValidate: true })
                }
              }}
            >
              <SelectTrigger id="alta-lector-equipo" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>{t('altaLector.equipoPlaceholder')}</SelectItem>
                {disponibles.map((equipo) => (
                  <SelectItem key={equipo.id} value={equipo.id}>
                    {t('altaLector.opcionEquipo', {
                      modelo: equipo.modelo,
                      serie: equipo.numeroSerie,
                    })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="alta-lector-modelo"
          etiqueta={t('altaLector.modelo')}
          error={errors.modelo?.message}
          requerido
        >
          <Input
            id="alta-lector-modelo"
            maxLength={80}
            autoComplete="off"
            {...formulario.register('modelo')}
          />
        </Campo>

        <Campo
          id="alta-lector-puerto"
          etiqueta={t('altaLector.puerto')}
          ayuda={t('altaLector.puertoAyuda')}
          error={errors.numeroPuerto?.message}
          requerido
        >
          <Input
            id="alta-lector-puerto"
            inputMode="numeric"
            maxLength={2}
            autoComplete="off"
            {...formulario.register('numeroPuerto')}
          />
        </Campo>
      </div>

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
