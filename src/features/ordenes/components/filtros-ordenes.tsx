import { X } from 'lucide-react'

import type { FraccionamientoResumen } from '@/entities/fraccionamiento-empresa/types'
import {
  ESTADOS_ORDEN_SERVICIO,
  TIPOS_ORDEN_SERVICIO,
  type EstadoOrdenServicio,
  type TipoOrdenServicio,
} from '@/entities/orden-servicio/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { NativeSelect } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'

export interface FiltrosUrlOrdenes {
  fraccionamientoId?: string
  tipo?: TipoOrdenServicio
  estado?: EstadoOrdenServicio
}

interface EstadoConsultaFraccionamientos {
  isPending: boolean
  isError: boolean
  error: unknown
  refetch: () => unknown
}

interface FiltrosOrdenesProps {
  filtros: FiltrosUrlOrdenes
  fraccionamientos: readonly FraccionamientoResumen[]
  consultaFraccionamientos: EstadoConsultaFraccionamientos
  alCambiar: (cambios: Partial<FiltrosUrlOrdenes>) => void
  alLimpiar: () => void
}

/** Filtros de órdenes de servicio sincronizados con la URL. */
export function FiltrosOrdenes({
  filtros,
  fraccionamientos,
  consultaFraccionamientos,
  alCambiar,
  alLimpiar,
}: FiltrosOrdenesProps) {
  const { t } = useTranslation('ordenes')
  const hayFiltros = Boolean(filtros.fraccionamientoId || filtros.tipo || filtros.estado)

  return (
    <div className="flex flex-col gap-3">
      <ErrorCargaFraccionamientos
        consulta={consultaFraccionamientos}
        alReintentar={() => void consultaFraccionamientos.refetch()}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-orden-fraccionamiento">{t('filtros.fraccionamiento')}</Label>
          <NativeSelect
            id="filtro-orden-fraccionamiento"
            disabled={consultaFraccionamientos.isPending || consultaFraccionamientos.isError}
            value={filtros.fraccionamientoId ?? ''}
            onChange={(evento) => alCambiar({ fraccionamientoId: evento.target.value || undefined })}
          >
            <option value="">{t('filtros.todosLosFraccionamientos')}</option>
            {fraccionamientos.map((fraccionamiento) => (
              <option key={fraccionamiento.id} value={fraccionamiento.id}>
                {fraccionamiento.nombre}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-orden-tipo">{t('filtros.tipo')}</Label>
          <NativeSelect
            id="filtro-orden-tipo"
            value={filtros.tipo ?? ''}
            onChange={(evento) =>
              alCambiar({ tipo: (evento.target.value || undefined) as TipoOrdenServicio | undefined })
            }
          >
            <option value="">{t('filtros.todosLosTipos')}</option>
            {TIPOS_ORDEN_SERVICIO.map((tipo) => (
              <option key={tipo} value={tipo}>
                {t(`tipo.${tipo}`)}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-orden-estado">{t('filtros.estado')}</Label>
          <NativeSelect
            id="filtro-orden-estado"
            value={filtros.estado ?? ''}
            onChange={(evento) =>
              alCambiar({ estado: (evento.target.value || undefined) as EstadoOrdenServicio | undefined })
            }
          >
            <option value="">{t('filtros.todosLosEstados')}</option>
            {ESTADOS_ORDEN_SERVICIO.map((estado) => (
              <option key={estado} value={estado}>
                {t(`estado.${estado}`)}
              </option>
            ))}
          </NativeSelect>
        </div>
      </div>

      {hayFiltros ? (
        <div className="flex justify-end">
          <Button type="button" variant="ghost" size="sm" onClick={alLimpiar}>
            <X aria-hidden />
            {t('acciones.limpiarFiltros')}
          </Button>
        </div>
      ) : null}
    </div>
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
