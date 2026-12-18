import { ListFilter } from 'lucide-react'
import { useId } from 'react'

import { useTranslation } from '@/lib/i18n'
import type { EstadoEquipo, Modalidad } from '@/mocks/pantallas/inventario'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

export const ESTADOS: readonly EstadoEquipo[] = [
  'almacen',
  'asignado',
  'instalado',
  'reparacion',
  'vendido',
  'perdido',
]
export const MODALIDADES: readonly Modalidad[] = ['venta', 'renta', 'prestamo']

export interface FiltrosEquipo {
  estados: readonly EstadoEquipo[]
  modalidades: readonly Modalidad[]
}

export const SIN_FILTROS: FiltrosEquipo = { estados: [], modalidades: [] }

function alternar<T>(lista: readonly T[], valor: T) {
  return lista.includes(valor) ? lista.filter((actual) => actual !== valor) : [...lista, valor]
}

/** Filtros en una ventana emergente: se combinan varios sin ocupar espacio en la página. */
export function FiltrosInventario({
  filtros,
  alCambiar,
}: {
  filtros: FiltrosEquipo
  alCambiar: (filtros: FiltrosEquipo) => void
}) {
  const { t } = useTranslation('inventario')
  const id = useId()
  const activos = filtros.estados.length + filtros.modalidades.length
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant={activos > 0 ? 'primary' : 'secondary'} size="sm">
          <ListFilter aria-hidden />
          {activos > 0 ? t('filtros.botonConCuenta', { count: activos }) : t('filtros.boton')}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64">
        <h2 className="mb-3 text-sm font-semibold">{t('filtros.titulo')}</h2>
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-xs font-medium text-texto-tenue">{t('filtros.estado')}</legend>
          {ESTADOS.map((estado) => (
            <Casilla
              key={estado}
              id={`${id}-${estado}`}
              etiqueta={t(`estado.${estado}`)}
              marcada={filtros.estados.includes(estado)}
              alCambiar={() => alCambiar({ ...filtros, estados: alternar(filtros.estados, estado) })}
            />
          ))}
        </fieldset>
        <fieldset className="mt-4 flex flex-col gap-1.5">
          <legend className="mb-1.5 text-xs font-medium text-texto-tenue">{t('filtros.modalidad')}</legend>
          {MODALIDADES.map((modalidad) => (
            <Casilla
              key={modalidad}
              id={`${id}-${modalidad}`}
              etiqueta={t(`modalidad.${modalidad}`)}
              marcada={filtros.modalidades.includes(modalidad)}
              alCambiar={() =>
                alCambiar({ ...filtros, modalidades: alternar(filtros.modalidades, modalidad) })
              }
            />
          ))}
        </fieldset>
        {activos > 0 ? (
          <Button variant="ghost" size="sm" className="mt-3 w-full" onClick={() => alCambiar(SIN_FILTROS)}>
            {t('filtros.limpiar')}
          </Button>
        ) : null}
      </PopoverContent>
    </Popover>
  )
}

function Casilla({
  id,
  etiqueta,
  marcada,
  alCambiar,
}: {
  id: string
  etiqueta: string
  marcada: boolean
  alCambiar: () => void
}) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <Checkbox id={id} checked={marcada} onCheckedChange={alCambiar} />
      <label htmlFor={id} className="cursor-pointer">
        {etiqueta}
      </label>
    </div>
  )
}
