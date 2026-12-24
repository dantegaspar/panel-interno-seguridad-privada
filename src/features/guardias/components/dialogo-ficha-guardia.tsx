import type { ReactNode } from 'react'

import { useFichaGuardiaFraccionamiento } from '@/entities/guardia-empresa/hooks/use-guardia-empresa'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/utils/format'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { ChipEstado } from '@/components/patterns/chip-estado'
import { EstadoCargandoDefiniciones, EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'

interface GuardiaSeleccionado {
  fraccionamientoId: string
  guardiaId: string
}

interface DialogoFichaGuardiaProps {
  guardia: GuardiaSeleccionado | null
  alCerrar: () => void
}

/** Diálogo con la ficha de un guardia de un fraccionamiento (incluidos los dados de baja para retiros). */
export function DialogoFichaGuardia({ guardia, alCerrar }: DialogoFichaGuardiaProps) {
  const { t } = useTranslation('guardias')
  const consulta = useFichaGuardiaFraccionamiento(
    guardia?.fraccionamientoId ?? null,
    guardia?.guardiaId ?? null,
    { enabled: guardia !== null },
  )

  function renderContenido(): ReactNode {
    if (consulta.isPending) return <EstadoCargandoDefiniciones elementos={5} />
    if (consulta.isError) {
      if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
      return <EstadoError error={consulta.error} esFicha alReintentar={() => void consulta.refetch()} />
    }
    const ficha = consulta.data
    return (
      <dl className="divide-y divide-borde text-sm">
        <Dato etiqueta={t('ficha.nombre')}>{ficha.nombre}</Dato>
        <Dato etiqueta={t('ficha.estado')}>
          <ChipEstado tono={ficha.estaVigente ? 'exito' : 'neutro'}>
            {ficha.estaVigente ? t('ficha.vigente') : t('ficha.baja')}
          </ChipEstado>
        </Dato>
        <Dato etiqueta={t('ficha.plantilla')}>
          <ChipEstado tono={ficha.estaEnLaPlantilla ? 'info' : 'neutro'}>
            {ficha.estaEnLaPlantilla ? t('ficha.enPlantilla') : t('ficha.fueraPlantilla')}
          </ChipEstado>
        </Dato>
        <Dato etiqueta={t('ficha.cuenta')}>
          {ficha.tieneCuenta ? t('ficha.conCuenta') : t('ficha.sinCuenta')}
        </Dato>
        <Dato etiqueta={t('ficha.altaEn')}>{formatDateTime(ficha.creadoEn)}</Dato>
      </dl>
    )
  }

  return (
    <Dialog open={guardia !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="pr-8 leading-snug">{t('ficha.titulo')}</DialogTitle>
        </DialogHeader>
        {guardia ? renderContenido() : null}
      </DialogContent>
    </Dialog>
  )
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-2.5">
      <dt className="shrink-0 text-texto-suave">{etiqueta}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  )
}
