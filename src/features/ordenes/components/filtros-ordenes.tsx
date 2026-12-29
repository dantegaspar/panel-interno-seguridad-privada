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
          <Select
            disabled={consultaFraccionamientos.isPending || consultaFraccionamientos.isError}
            value={valorParaSelect(filtros.fraccionamientoId ?? '')}
            onValueChange={(valor) => alCambiar({ fraccionamientoId: valorDesdeSelect(valor) || undefined })}
          >
            <SelectTrigger id="filtro-orden-fraccionamiento">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={VALOR_SELECT_VACIO}>{t('filtros.todosLosFraccionamientos')}</SelectItem>
              {fraccionamientos.map((fraccionamiento) => (
                <SelectItem key={fraccionamiento.id} value={fraccionamiento.id}>
                  {fraccionamiento.nombre}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-orden-tipo">{t('filtros.tipo')}</Label>
          <Select
            value={valorParaSelect(filtros.tipo ?? '')}
            onValueChange={(valor) =>
              alCambiar({ tipo: (valorDesdeSelect(valor) || undefined) as TipoOrdenServicio | undefined })
            }
          >
            <SelectTrigger id="filtro-orden-tipo">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={VALOR_SELECT_VACIO}>{t('filtros.todosLosTipos')}</SelectItem>
              {TIPOS_ORDEN_SERVICIO.map((tipo) => (
                <SelectItem key={tipo} value={tipo}>
                  {t(`tipo.${tipo}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-orden-estado">{t('filtros.estado')}</Label>
          <Select
            value={valorParaSelect(filtros.estado ?? '')}
            onValueChange={(valor) =>
              alCambiar({ estado: (valorDesdeSelect(valor) || undefined) as EstadoOrdenServicio | undefined })
            }
          >
            <SelectTrigger id="filtro-orden-estado">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={VALOR_SELECT_VACIO}>{t('filtros.todosLosEstados')}</SelectItem>
              {ESTADOS_ORDEN_SERVICIO.map((estado) => (
                <SelectItem key={estado} value={estado}>
                  {t(`estado.${estado}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
