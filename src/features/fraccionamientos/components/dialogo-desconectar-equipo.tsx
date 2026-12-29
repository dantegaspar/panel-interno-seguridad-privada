import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { Controller, useForm, type UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'

import { useDesconectarEquipoFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import {
  esquemaDesconectarEquipo,
  type DatosDesconectarEquipo,
  type EquipoFraccionamiento,
} from '@/entities/fraccionamiento-empresa/types'
import { instalacionKeys } from '@/entities/instalacion/hooks/instalacion.keys'
import { useCasetasInstalacion } from '@/entities/instalacion/hooks/use-instalacion'
import { ApiError } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
import { Alert } from '@/components/ui/alert'
import { Dialog, DialogContent } from '@/components/ui/dialog'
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

const OPCIONES_ERRORES: ApiFieldErrorOptions<DatosDesconectarEquipo> = {
  fields: ['tabletId', 'codigo'],
}

interface DialogoDesconectarEquipoProps {
  fraccionamientoId: string
  equipo: EquipoFraccionamiento | null
  alCerrar: () => void
}

/**
 * Diálogo para desconectar un equipo en un fraccionamiento dado de baja.
 * Si el equipo es una tablet sin registro ligado, permite elegir cuál tablet de caseta desconectar.
 */
export function DialogoDesconectarEquipo({
  fraccionamientoId,
  equipo,
  alCerrar,
}: DialogoDesconectarEquipoProps) {
  return (
    <Dialog open={equipo !== null} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {equipo ? (
          <FormularioDesconectarEquipo
            fraccionamientoId={fraccionamientoId}
            equipo={equipo}
            alCerrar={alCerrar}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioDesconectarEquipo({
  fraccionamientoId,
  equipo,
  alCerrar,
}: Omit<DialogoDesconectarEquipoProps, 'equipo'> & { equipo: EquipoFraccionamiento }) {
  const { t } = useTranslation('fraccionamientos')
  const queryClient = useQueryClient()
  const desconexion = useDesconectarEquipoFraccionamiento(fraccionamientoId)
  const [mostrarSelectorTablet, setMostrarSelectorTablet] = useState(false)
  const formulario = useForm<DatosDesconectarEquipo>({
    resolver: zodResolver(esquemaDesconectarEquipo),
    defaultValues: { tabletId: '', codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, desconexion, OPCIONES_ERRORES)
  const nombreEquipo = `${t(`equipos.tipo.${equipo.tipo}`)} ${equipo.modelo}`

  function enviar(datos: DatosDesconectarEquipo) {
    if (desconexion.isPending) return
    if (mostrarSelectorTablet && !datos.tabletId?.trim()) {
      formulario.setError('tabletId', { message: t('equipos.desconexion.tabletPlaceholder') })
      formulario.setFocus('tabletId')
      return
    }
    desconexion.mutate(
      { equipoId: equipo.id, datos },
      {
        onSuccess: () => {
          void queryClient.invalidateQueries({ queryKey: instalacionKeys.casetas(fraccionamientoId) })
          toast.success(t('equipos.desconexion.toastTitulo', { equipo: nombreEquipo }))
          alCerrar()
        },
        onError: (error) => {
          if (error instanceof ApiError && error.fieldErrors.some((item) => item.campo === 'tabletId')) {
            setMostrarSelectorTablet(true)
          }
        },
      },
    )
  }

  return (
    <FormularioDialogo
      titulo={t('equipos.desconexion.titulo', { equipo: nombreEquipo })}
      descripcion={t('equipos.desconexion.descripcion', { serie: equipo.numeroSerie })}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('equipos.desconexion.enviar')}
      varianteEnviar="peligro"
      cargando={desconexion.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      {mostrarSelectorTablet ? (
        <SelectorTabletDesconexion fraccionamientoId={fraccionamientoId} formulario={formulario} />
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

function SelectorTabletDesconexion({
  fraccionamientoId,
  formulario,
}: {
  fraccionamientoId: string
  formulario: UseFormReturn<DatosDesconectarEquipo>
}) {
  const { t } = useTranslation('fraccionamientos')
  const casetas = useCasetasInstalacion(fraccionamientoId)
  const { errors } = formulario.formState

  const tabletsSinRegistrar = (casetas.data?.casetas ?? []).flatMap((caseta) =>
    caseta.tablets
      .filter((tablet) => !tablet.estaRegistrada)
      .map((tablet) => ({ casetaNombre: caseta.nombre, tablet })),
  )
  const habilitado = casetas.isSuccess && tabletsSinRegistrar.length > 0

  useEffect(() => {
    if (habilitado) {
      formulario.setFocus('tabletId')
    }
  }, [habilitado, formulario])

  return (
    <div className="flex flex-col gap-3">
      {casetas.isPending ? <EstadoCargandoLista filas={2} derecha="chip" /> : null}
      {casetas.isError ? (
        <EstadoError error={casetas.error} alReintentar={() => void casetas.refetch()} />
      ) : null}
      {casetas.isSuccess && tabletsSinRegistrar.length === 0 ? (
        <Alert tone="info">{t('equipos.desconexion.sinTabletsDisponibles')}</Alert>
      ) : null}
      <Controller
        control={formulario.control}
        name="tabletId"
        render={({ field }) => (
          <Campo
            id="desconectar-tablet"
            etiqueta={t('equipos.desconexion.tabletEtiqueta')}
            ayuda={t('equipos.desconexion.tabletAyuda')}
            error={errors.tabletId?.message}
            requerido
          >
            <Select
              name={field.name}
              value={valorParaSelect(field.value ?? '')}
              disabled={!habilitado}
              onValueChange={(valor) => field.onChange(valorDesdeSelect(valor))}
            >
              <SelectTrigger id="desconectar-tablet" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>
                  {t('equipos.desconexion.tabletPlaceholder')}
                </SelectItem>
                {tabletsSinRegistrar.map(({ casetaNombre, tablet }) => (
                  <SelectItem key={tablet.id} value={tablet.id}>
                    {t('equipos.desconexion.tabletOpcion', {
                      caseta: casetaNombre,
                      tablet: tablet.nombre,
                      estado: tablet.estaActivada
                        ? t('equipos.desconexion.tabletActivada')
                        : t('equipos.desconexion.tabletSinActivar'),
                    })}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />
    </div>
  )
}
