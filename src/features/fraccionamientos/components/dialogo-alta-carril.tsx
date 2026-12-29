import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeAltaCarril } from '@/entities/instalacion/hooks/use-instalacion'
import {
  esquemaAltaCarril,
  SENTIDOS_CARRIL,
  TIPOS_CARRIL,
  USOS_CARRIL,
  type CasetaInstalada,
  type DatosAltaCarril,
} from '@/entities/instalacion/types'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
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
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosAltaCarril> = {
  fields: [
    'nombre',
    'tipo',
    'sentido',
    'uso',
    'controladorId',
    'numeroRelevador',
    'tieneSenalesEstado',
    'codigo',
  ],
}

interface DialogoAltaCarrilProps {
  fraccionamientoId: string
  caseta: CasetaInstalada | null
  alCerrar: () => void
}

/** Diálogo para dar de alta un carril en una caseta, con o sin controlador vigente. */
export function DialogoAltaCarril({ fraccionamientoId, caseta, alCerrar }: DialogoAltaCarrilProps) {
  return (
    <Dialog open={caseta !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {caseta ? (
          <FormularioAltaCarril fraccionamientoId={fraccionamientoId} caseta={caseta} alCerrar={alCerrar} />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioAltaCarril({
  fraccionamientoId,
  caseta,
  alCerrar,
}: Omit<DialogoAltaCarrilProps, 'caseta'> & { caseta: CasetaInstalada }) {
  const { t } = useTranslation('instalacion')
  const alta = useDarDeAltaCarril(fraccionamientoId)
  const formulario = useForm<DatosAltaCarril>({
    resolver: zodResolver(esquemaAltaCarril),
    defaultValues: {
      nombre: '',
      tipo: TIPOS_CARRIL[0],
      sentido: SENTIDOS_CARRIL[0],
      uso: USOS_CARRIL[0],
      controladorId: '',
      numeroRelevador: '',
      tieneSenalesEstado: false,
      codigo: '',
    },
  })
  const { errors } = formulario.formState
  const controladorSeleccionado = useWatch({ control: formulario.control, name: 'controladorId' })
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, OPCIONES_ERRORES)

  function enviar(datos: DatosAltaCarril) {
    if (alta.isPending) return
    alta.mutate(
      { casetaId: caseta.id, datos },
      {
        onSuccess: (respuesta) => {
          toast.success(t('altaCarril.toastTitulo', { nombre: respuesta.nombre }))
          alCerrar()
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('altaCarril.titulo', { caseta: caseta.nombre })}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('altaCarril.enviar')}
      cargando={alta.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Campo
        id="alta-carril-nombre"
        etiqueta={t('altaCarril.nombre')}
        ayuda={t('altaCarril.nombreAyuda')}
        error={errors.nombre?.message}
        requerido
      >
        <Input id="alta-carril-nombre" maxLength={60} autoComplete="off" {...formulario.register('nombre')} />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-3">
        <Controller
          control={formulario.control}
          name="tipo"
          render={({ field }) => (
            <Campo
              id="alta-carril-tipo"
              etiqueta={t('altaCarril.tipo')}
              error={errors.tipo?.message}
              requerido
            >
              <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="alta-carril-tipo" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_CARRIL.map((tipo) => (
                    <SelectItem key={tipo} value={tipo}>
                      {t(`carril.tipo.${tipo}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
        />

        <Controller
          control={formulario.control}
          name="sentido"
          render={({ field }) => (
            <Campo
              id="alta-carril-sentido"
              etiqueta={t('altaCarril.sentido')}
              error={errors.sentido?.message}
              requerido
            >
              <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="alta-carril-sentido" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SENTIDOS_CARRIL.map((sentido) => (
                    <SelectItem key={sentido} value={sentido}>
                      {t(`carril.sentido.${sentido}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
        />

        <Controller
          control={formulario.control}
          name="uso"
          render={({ field }) => (
            <Campo id="alta-carril-uso" etiqueta={t('altaCarril.uso')} error={errors.uso?.message} requerido>
              <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="alta-carril-uso" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {USOS_CARRIL.map((uso) => (
                    <SelectItem key={uso} value={uso}>
                      {t(`altaCarril.usos.${uso}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
        />
      </div>

      <Controller
        control={formulario.control}
        name="controladorId"
        render={({ field }) => (
          <Campo
            id="alta-carril-controlador"
            etiqueta={t('altaCarril.controlador')}
            error={errors.controladorId?.message}
          >
            <Select
              name={field.name}
              value={valorParaSelect(field.value)}
              onValueChange={(valor) => {
                const limpio = valorDesdeSelect(valor)
                field.onChange(limpio)
                if (!limpio) {
                  formulario.setValue('numeroRelevador', '', { shouldValidate: true })
                  formulario.setValue('tieneSenalesEstado', false)
                }
              }}
            >
              <SelectTrigger id="alta-carril-controlador" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>{t('altaCarril.sinControladorOpcion')}</SelectItem>
                {caseta.controladores.map((controlador) => (
                  <SelectItem key={controlador.id} value={controlador.id}>
                    {`${controlador.modelo} · ${controlador.numeroSerie}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />

      {controladorSeleccionado ? (
        <>
          <Campo
            id="alta-carril-relevador"
            etiqueta={t('altaCarril.relevador')}
            ayuda={t('altaCarril.relevadorAyuda')}
            error={errors.numeroRelevador?.message}
            requerido
          >
            <Input
              id="alta-carril-relevador"
              inputMode="numeric"
              maxLength={2}
              autoComplete="off"
              {...formulario.register('numeroRelevador')}
            />
          </Campo>

          <Controller
            control={formulario.control}
            name="tieneSenalesEstado"
            render={({ field }) => (
              <div className="flex items-center gap-2.5">
                <Checkbox
                  id="alta-carril-senales"
                  checked={field.value}
                  onCheckedChange={(valor) => field.onChange(valor === true)}
                />
                <Label htmlFor="alta-carril-senales" className="cursor-pointer font-normal">
                  {t('altaCarril.senalesEstado')}
                </Label>
              </div>
            )}
          />
        </>
      ) : null}

      <CampoCodigoAutenticador
        registro={formulario.register('codigo')}
        error={errors.codigo?.message}
        etiqueta={t('codigo.etiqueta')}
        ayuda={t('codigo.ayuda')}
      />
    </FormularioDialogo>
  )
}
