import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useTodosLosEquiposFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useDarDeAltaControlador } from '@/entities/instalacion/hooks/use-instalacion'
import {
  esquemaAltaControlador,
  type CasetaInstalada,
  type DatosAltaControlador,
} from '@/entities/instalacion/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaControlador> = {
  fields: ['equipoId', 'modelo', 'tieneRespaldo4g', 'codigo'],
}

interface DialogoAltaControladorProps {
  fraccionamientoId: string
  caseta: CasetaInstalada | null
  seriesEnUso: ReadonlySet<string>
  alCerrar: () => void
}

/** Diálogo para dar de alta un controlador en una caseta desde el equipo asignado al fraccionamiento. */
export function DialogoAltaControlador({
  fraccionamientoId,
  caseta,
  seriesEnUso,
  alCerrar,
}: DialogoAltaControladorProps) {
  return (
    <Dialog open={caseta !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {caseta ? (
          <FormularioAltaControlador
            fraccionamientoId={fraccionamientoId}
            caseta={caseta}
            seriesEnUso={seriesEnUso}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioAltaControlador({
  fraccionamientoId,
  caseta,
  seriesEnUso,
  alCerrar,
}: Omit<DialogoAltaControladorProps, 'caseta'> & { caseta: CasetaInstalada }) {
  const { t } = useTranslation('instalacion')
  const alta = useDarDeAltaControlador(fraccionamientoId)
  const equipos = useTodosLosEquiposFraccionamiento(fraccionamientoId)
  const formulario = useForm<DatosAltaControlador>({
    resolver: zodResolver(esquemaAltaControlador),
    defaultValues: {
      equipoId: '',
      modelo: '',
      tieneRespaldo4g: false,
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, OPCIONES_ERRORES)

  const disponibles = (equipos.data ?? []).filter(
    (equipo) =>
      equipo.tipo === 'controlador' &&
      (equipo.estado === 'asignado' || equipo.estado === 'instalado') &&
      !seriesEnUso.has(equipo.numeroSerie),
  )

  function enviar(datos: DatosAltaControlador) {
    if (alta.isPending) return
    alta.mutate(
      { casetaId: caseta.id, datos },
      {
        onSuccess: (respuesta) => {
          toast.success(t('altaControlador.toastTitulo', { modelo: respuesta.modelo }))
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('altaControlador.titulo', { caseta: caseta.nombre })}
      descripcion={t('altaControlador.descripcion')}
      aviso={
        equipos.isSuccess && disponibles.length === 0 ? (
          <Alert tone="info">{t('altaControlador.sinEquipos')}</Alert>
        ) : null
      }
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('altaControlador.enviar')}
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
            id="alta-controlador-equipo"
            etiqueta={t('altaControlador.equipo')}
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
              <SelectTrigger id="alta-controlador-equipo" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>{t('altaControlador.equipoPlaceholder')}</SelectItem>
                {disponibles.map((equipo) => (
                  <SelectItem key={equipo.id} value={equipo.id}>
                    {t('altaControlador.opcionEquipo', {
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

      <Campo
        id="alta-controlador-modelo"
        etiqueta={t('altaControlador.modelo')}
        error={errors.modelo?.message}
        requerido
      >
        <Input
          id="alta-controlador-modelo"
          maxLength={80}
          autoComplete="off"
          {...formulario.register('modelo')}
        />
      </Campo>

      <Controller
        control={formulario.control}
        name="tieneRespaldo4g"
        render={({ field }) => (
          <div className="flex items-center gap-2.5">
            <Checkbox
              id="alta-controlador-respaldo-4g"
              checked={field.value}
              onCheckedChange={(valor) => field.onChange(valor === true)}
            />
            <Label htmlFor="alta-controlador-respaldo-4g" className="cursor-pointer font-normal">
              {t('altaControlador.respaldo4g')}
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
