import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import type { CasetaInstalada } from '@/entities/instalacion/types'
import { useRegistrarLevantamiento } from '@/entities/orden-servicio/hooks/use-orden-servicio'
import {
  esquemaRegistrarLevantamiento,
  TIPOS_RED_LEVANTAMIENTO,
  type DatosRegistrarLevantamiento,
} from '@/entities/orden-servicio/types'
import { ApiError } from '@/lib/api/client'
import { classifyError } from '@/lib/api/errors'
import { useTranslation } from '@/lib/i18n'
import { applyApiFieldErrors, getGeneralApiErrors, type ApiFieldErrorOptions } from '@/utils/form-api-errors'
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
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosRegistrarLevantamiento> = {
  fields: ['casetaId', 'marcaPluma', 'tipoRed', 'electricidad', 'distanciaLecturaMetros'],
}

interface DialogoLevantamientoProps {
  fraccionamientoId: string
  casetas: readonly CasetaInstalada[]
  abierto: boolean
  alCerrar: () => void
}

/** Diálogo para registrar un levantamiento técnico de un acceso (sin código del autenticador). */
export function DialogoLevantamiento({
  fraccionamientoId,
  casetas,
  abierto,
  alCerrar,
}: DialogoLevantamientoProps) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? (
          <FormularioLevantamiento
            fraccionamientoId={fraccionamientoId}
            casetas={casetas}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioLevantamiento({
  fraccionamientoId,
  casetas,
  alCerrar,
}: Omit<DialogoLevantamientoProps, 'abierto'>) {
  const { t } = useTranslation('ordenes')
  const registrar = useRegistrarLevantamiento(fraccionamientoId)
  const formulario = useForm<DatosRegistrarLevantamiento>({
    resolver: zodResolver(esquemaRegistrarLevantamiento),
    defaultValues: {
      casetaId: '',
      marcaPluma: '',
      tipoRed: TIPOS_RED_LEVANTAMIENTO[0],
      electricidad: '',
      distanciaLecturaMetros: '',
    },
  })
  const { errors } = formulario.formState
  const { setError, setFocus } = formulario

  useEffect(() => {
    if (registrar.isPending || !registrar.isError) return
    applyApiFieldErrors(registrar.error, setError, OPCIONES_ERRORES)
    if (!(registrar.error instanceof ApiError) || classifyError(registrar.error) !== 'api') return
    for (const { campo } of registrar.error.fieldErrors) {
      const encontrado = OPCIONES_ERRORES.fields.find((item) => item === campo)
      if (encontrado) {
        setFocus(encontrado)
        return
      }
    }
  }, [registrar.isPending, registrar.isError, registrar.error, setError, setFocus])

  const errorGeneral = registrar.isError
    ? getGeneralApiErrors(registrar.error, OPCIONES_ERRORES).join('\n')
    : ''

  function enviar(datos: DatosRegistrarLevantamiento) {
    if (registrar.isPending) return
    registrar.mutate(datos, {
      onSuccess: () => {
        toast.success(t('levantamientos.dialogo.toastTitulo'))
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('levantamientos.dialogo.titulo')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('levantamientos.dialogo.enviar')}
      cargando={registrar.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Controller
        control={formulario.control}
        name="casetaId"
        render={({ field }) => (
          <Campo
            id="levantamiento-caseta"
            etiqueta={t('levantamientos.dialogo.caseta')}
            error={errors.casetaId?.message}
          >
            <Select
              name={field.name}
              value={valorParaSelect(field.value)}
              onValueChange={(valor) => field.onChange(valorDesdeSelect(valor))}
            >
              <SelectTrigger id="levantamiento-caseta" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>
                  {t('levantamientos.dialogo.casetaPlaceholder')}
                </SelectItem>
                {casetas.map((caseta) => (
                  <SelectItem key={caseta.id} value={caseta.id}>
                    {caseta.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="levantamiento-marca-pluma"
          etiqueta={t('levantamientos.dialogo.marcaPluma')}
          error={errors.marcaPluma?.message}
          requerido
        >
          <Input
            id="levantamiento-marca-pluma"
            maxLength={80}
            autoComplete="off"
            {...formulario.register('marcaPluma')}
          />
        </Campo>

        <Controller
          control={formulario.control}
          name="tipoRed"
          render={({ field }) => (
            <Campo
              id="levantamiento-tipo-red"
              etiqueta={t('levantamientos.dialogo.tipoRed')}
              error={errors.tipoRed?.message}
              requerido
            >
              <Select name={field.name} value={field.value} onValueChange={field.onChange}>
                <SelectTrigger id="levantamiento-tipo-red" ref={field.ref} onBlur={field.onBlur}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TIPOS_RED_LEVANTAMIENTO.map((tipo) => (
                    <SelectItem key={tipo} value={tipo}>
                      {t(`levantamientos.tipoRed.${tipo}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>
          )}
        />
      </div>

      <Campo
        id="levantamiento-electricidad"
        etiqueta={t('levantamientos.dialogo.electricidad')}
        error={errors.electricidad?.message}
        requerido
      >
        <Input
          id="levantamiento-electricidad"
          maxLength={200}
          autoComplete="off"
          {...formulario.register('electricidad')}
        />
      </Campo>

      <Campo
        id="levantamiento-distancia"
        etiqueta={t('levantamientos.dialogo.distancia')}
        ayuda={t('levantamientos.dialogo.distanciaAyuda')}
        error={errors.distanciaLecturaMetros?.message}
        requerido
      >
        <Input
          id="levantamiento-distancia"
          inputMode="decimal"
          autoComplete="off"
          {...formulario.register('distanciaLecturaMetros')}
        />
      </Campo>
    </FormularioDialogo>
  )
}
