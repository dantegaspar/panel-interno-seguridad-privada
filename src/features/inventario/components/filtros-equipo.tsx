import { Search, X } from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'

import { ESTADOS_EQUIPO, TIPOS_EQUIPO, type EstadoEquipo, type TipoEquipo } from '@/entities/equipo/types'
import type { FraccionamientoResumen } from '@/entities/fraccionamiento-empresa/types'
import { useTranslation } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Input, NativeSelect } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export interface FiltrosUrlEquipos {
  tipo?: TipoEquipo
  estado?: EstadoEquipo
  numeroSerie?: string
  fraccionamientoId?: string
  incluirVendidos?: boolean
}

interface FiltrosEquiposProps {
  filtros: FiltrosUrlEquipos
  fraccionamientos: readonly FraccionamientoResumen[]
  alCambiar: (cambios: Partial<FiltrosUrlEquipos>) => void
  alLimpiar: () => void
}

/** Filtros reales del inventario sincronizados con la URL. */
export function FiltrosEquipos({ filtros, fraccionamientos, alCambiar, alLimpiar }: FiltrosEquiposProps) {
  const { t } = useTranslation('inventario')
  const [borrador, setBorrador] = useState<{ base: string | undefined; valor: string } | null>(null)
  const serieInput =
    borrador && borrador.base === filtros.numeroSerie ? borrador.valor : (filtros.numeroSerie ?? '')

  useEffect(() => {
    const limpio = serieInput.trim() || undefined
    if (limpio === filtros.numeroSerie) return
    const timer = window.setTimeout(() => {
      alCambiar({ numeroSerie: limpio })
    }, 300)
    return () => window.clearTimeout(timer)
  }, [serieInput, filtros.numeroSerie, alCambiar])

  const hayFiltros = Boolean(
    filtros.tipo ||
    filtros.estado ||
    filtros.numeroSerie ||
    filtros.fraccionamientoId ||
    filtros.incluirVendidos,
  )

  function enviarSerie(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    alCambiar({ numeroSerie: serieInput.trim() || undefined })
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <form onSubmit={enviarSerie} className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-equipo-serie">{t('filtros.numeroSerie')}</Label>
          <div className="relative">
            <Search
              aria-hidden
              className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-texto-tenue"
            />
            <Input
              id="filtro-equipo-serie"
              type="search"
              value={serieInput}
              placeholder={t('filtros.numeroSeriePlaceholder')}
              onChange={(evento) => setBorrador({ base: filtros.numeroSerie, valor: evento.target.value })}
              className="pl-8"
            />
          </div>
        </form>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-equipo-tipo">{t('filtros.tipo')}</Label>
          <NativeSelect
            id="filtro-equipo-tipo"
            value={filtros.tipo ?? ''}
            onChange={(evento) =>
              alCambiar({ tipo: (evento.target.value || undefined) as TipoEquipo | undefined })
            }
          >
            <option value="">{t('filtros.todosLosTipos')}</option>
            {TIPOS_EQUIPO.map((tipo) => (
              <option key={tipo} value={tipo}>
                {t(`tipo.${tipo}`)}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-equipo-estado">{t('filtros.estado')}</Label>
          <NativeSelect
            id="filtro-equipo-estado"
            value={filtros.estado ?? ''}
            onChange={(evento) =>
              alCambiar({ estado: (evento.target.value || undefined) as EstadoEquipo | undefined })
            }
          >
            <option value="">{t('filtros.todosLosEstados')}</option>
            {ESTADOS_EQUIPO.map((estado) => (
              <option key={estado} value={estado}>
                {t(`estado.${estado}`)}
              </option>
            ))}
          </NativeSelect>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label htmlFor="filtro-equipo-fraccionamiento">{t('filtros.fraccionamiento')}</Label>
          <NativeSelect
            id="filtro-equipo-fraccionamiento"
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
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm">
          <Checkbox
            id="filtro-equipo-vendidos"
            checked={Boolean(filtros.incluirVendidos)}
            onCheckedChange={(valor) => alCambiar({ incluirVendidos: valor === true ? true : undefined })}
          />
          <Label htmlFor="filtro-equipo-vendidos" className="cursor-pointer font-normal">
            {t('filtros.incluirVendidos')}
          </Label>
        </div>

        {hayFiltros ? (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => {
              setBorrador(null)
              alLimpiar()
            }}
          >
            <X aria-hidden />
            {t('acciones.limpiarFiltros')}
          </Button>
        ) : null}
      </div>
    </div>
  )
}
