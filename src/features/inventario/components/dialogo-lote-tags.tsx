import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'

import { useDarDeAltaLoteTags, useEntregarTags } from '@/entities/equipo/hooks/use-equipo'
import {
  esquemaAltaLoteTags,
  esquemaEntregarTags,
  type DatosAltaLoteTags,
  type DatosEntregarTags,
  type LoteTags,
} from '@/entities/equipo/types'
import { useOpcionesFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import type { ApiFieldErrorOptions } from '@/utils/form-api-errors'
import { formatNumber } from '@/utils/format'
import { useErroresFormularioCodigo } from '@/utils/use-errores-formulario-codigo'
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
import { EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'
import { Campo } from '@/components/patterns/formulario'
import { FormularioDialogo } from '@/components/patterns/formulario-dialogo'

const ERRORES_ALTA_LOTE: ApiFieldErrorOptions<DatosAltaLoteTags> = {
  fields: ['proveedor', 'tipoDeTag', 'cantidad', 'codigo'],
}

const ERRORES_ENTREGAR: ApiFieldErrorOptions<DatosEntregarTags> = {
  fields: ['fraccionamientoId', 'cantidad', 'codigo'],
}

export function DialogoAltaLoteTags({ abierto, alCerrar }: { abierto: boolean; alCerrar: () => void }) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>{abierto ? <FormularioAltaLoteTags alCerrar={alCerrar} /> : null}</DialogContent>
    </Dialog>
  )
}

function FormularioAltaLoteTags({ alCerrar }: { alCerrar: () => void }) {
  const { t } = useTranslation('inventario')
  const alta = useDarDeAltaLoteTags()
  const formulario = useForm<DatosAltaLoteTags>({
    resolver: zodResolver(esquemaAltaLoteTags),
    defaultValues: { proveedor: '', tipoDeTag: '', cantidad: '', codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, alta, ERRORES_ALTA_LOTE)

  function enviar(datos: DatosAltaLoteTags) {
    if (alta.isPending) return
    alta.mutate(datos, {
      onSuccess: (lote) => {
        toast.success(t('altaLote.toastTitulo', { proveedor: lote.proveedor }))
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('altaLote.titulo')}
      descripcion={t('altaLote.descripcion')}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('altaLote.enviar')}
      cargando={alta.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <Campo
        id="alta-lote-proveedor"
        etiqueta={t('altaLote.proveedor')}
        error={errors.proveedor?.message}
        requerido
      >
        <Input
          id="alta-lote-proveedor"
          maxLength={100}
          autoComplete="off"
          {...formulario.register('proveedor')}
        />
      </Campo>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo
          id="alta-lote-tipo"
          etiqueta={t('altaLote.tipoDeTag')}
          error={errors.tipoDeTag?.message}
          requerido
        >
          <Input
            id="alta-lote-tipo"
            maxLength={50}
            autoComplete="off"
            {...formulario.register('tipoDeTag')}
          />
        </Campo>

        <Campo
          id="alta-lote-cantidad"
          etiqueta={t('altaLote.cantidad')}
          error={errors.cantidad?.message}
          requerido
        >
          <Input
            id="alta-lote-cantidad"
            inputMode="numeric"
            autoComplete="off"
            {...formulario.register('cantidad')}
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

export function DialogoEntregarTags({
  lote,
  abierto,
  alCerrar,
  alEntregar,
}: {
  lote: LoteTags
  abierto: boolean
  alCerrar: () => void
  alEntregar?: (disponiblesDelLote: number) => void
}) {
  return (
    <Dialog open={abierto} onOpenChange={(sigueAbierto) => !sigueAbierto && alCerrar()}>
      <DialogContent>
        {abierto ? <FormularioEntregarTags lote={lote} alCerrar={alCerrar} alEntregar={alEntregar} /> : null}
      </DialogContent>
    </Dialog>
  )
}

function FormularioEntregarTags({
  lote,
  alCerrar,
  alEntregar,
}: {
  lote: LoteTags
  alCerrar: () => void
  alEntregar?: (disponiblesDelLote: number) => void
}) {
  const { t } = useTranslation('inventario')
  const entregar = useEntregarTags(lote.id)
  const fraccionamientos = useOpcionesFraccionamientos()
  const formulario = useForm<DatosEntregarTags>({
    resolver: zodResolver(esquemaEntregarTags),
    defaultValues: { fraccionamientoId: '', cantidad: '', codigo: '' },
  })
  const { errors } = formulario.formState
  const errorGeneral = useErroresFormularioCodigo(formulario, entregar, ERRORES_ENTREGAR)

  function enviar(datos: DatosEntregarTags) {
    if (entregar.isPending) return
    entregar.mutate(datos, {
      onSuccess: (respuesta) => {
        toast.success(t('entregarTags.toastTitulo'), {
          description: t('entregarTags.toastDetalle', {
            count: respuesta.cantidad,
            disponibles: formatNumber(respuesta.disponiblesDelLote),
          }),
        })
        alEntregar?.(respuesta.disponiblesDelLote)
        alCerrar()
      },
    })
  }

  return (
    <FormularioDialogo
      titulo={t('entregarTags.titulo')}
      descripcion={t('entregarTags.descripcion', { disponibles: formatNumber(lote.disponibles) })}
      error={errorGeneral}
      alCancelar={alCerrar}
      etiquetaEnviar={t('entregarTags.enviar')}
      cargando={entregar.isPending}
      onSubmit={formulario.handleSubmit(enviar)}
    >
      <ErrorCargaFraccionamientos
        consulta={fraccionamientos}
        alReintentar={() => void fraccionamientos.refetch()}
      />

      <Controller
        control={formulario.control}
        name="fraccionamientoId"
        render={({ field }) => (
          <Campo
            id="entregar-tags-fraccionamiento"
            etiqueta={t('entregarTags.fraccionamiento')}
            error={errors.fraccionamientoId?.message}
            requerido
          >
            <Select
              name={field.name}
              value={valorParaSelect(field.value)}
              disabled={fraccionamientos.isPending || fraccionamientos.isError}
              onValueChange={(valor) => field.onChange(valorDesdeSelect(valor))}
            >
              <SelectTrigger id="entregar-tags-fraccionamiento" ref={field.ref} onBlur={field.onBlur}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>
                  {t('entregarTags.fraccionamientoPlaceholder')}
                </SelectItem>
                {(fraccionamientos.data ?? []).map((fraccionamiento) => (
                  <SelectItem key={fraccionamiento.id} value={fraccionamiento.id}>
                    {fraccionamiento.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        )}
      />

      <Campo
        id="entregar-tags-cantidad"
        etiqueta={t('entregarTags.cantidad')}
        error={errors.cantidad?.message}
        requerido
      >
        <Input
          id="entregar-tags-cantidad"
          inputMode="numeric"
          autoComplete="off"
          {...formulario.register('cantidad')}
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

function ErrorCargaFraccionamientos({
  consulta,
  alReintentar,
}: {
  consulta: { isError: boolean; error: unknown }
  alReintentar: () => void
}) {
  if (!consulta.isError) return null
  if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
  return <EstadoError error={consulta.error} alReintentar={alReintentar} />
}
