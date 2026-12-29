import { useId, useState, type ReactNode } from 'react'

import { useLimitesJornada } from '@/entities/jornada/hooks/use-jornada'
import { ANIO_LIMITES_MAX, ANIO_LIMITES_MIN } from '@/entities/jornada/types'
import { isPermissionDenied } from '@/lib/api/client'
import { anioActualEnCdmx } from '@/entities/jornada/utils/fechas-y-nombres'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime, formatNumber } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import {
  EstadoCargandoDefiniciones,
  EstadoError,
  EstadoSinPermiso,
  EstadoVacio,
} from '@/components/patterns/estados'
import { Campo } from '@/components/patterns/formulario'
import { Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'

import { DialogoLimitesJornada } from './dialogo-limites'

const ANIOS_ANTERIORES = 5

/** Del año siguiente a cinco años atrás, más el elegido si queda fuera; el más reciente va primero. */
function aniosDisponibles(anioElegido: number): number[] {
  const siguiente = anioActualEnCdmx() + 1
  const cercanos = Array.from({ length: ANIOS_ANTERIORES + 2 }, (_, indice) => siguiente - indice)
  return [...new Set([...cercanos, anioElegido])]
    .filter((opcion) => opcion >= ANIO_LIMITES_MIN && opcion <= ANIO_LIMITES_MAX)
    .sort((a, b) => b - a)
}

/** Consulta y captura de límites de jornada semanales por año (solo Dirección). */
export function SeccionLimites({
  anio,
  activa,
  alCambiarAnio,
}: {
  anio: number
  activa: boolean
  alCambiarAnio: (anio: number) => void
}) {
  const { t } = useTranslation('jornada')
  const idAnio = useId()
  const [dialogoAbierto, setDialogoAbierto] = useState(false)
  const consulta = useLimitesJornada(anio, { enabled: activa })

  function renderContenido(): ReactNode {
    if (consulta.isPending) {
      return (
        <Card className="p-6">
          <EstadoCargandoDefiniciones elementos={3} />
        </Card>
      )
    }
    if (consulta.isError) {
      if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
      return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
    }
    if (consulta.data === null) {
      return (
        <EstadoVacio
          titulo={t('limites.vacioTitulo', { anio })}
          descripcion={t('limites.vacioDescripcion')}
          accion={<Button onClick={() => setDialogoAbierto(true)}>{t('limites.capturar')}</Button>}
        />
      )
    }

    const limites = consulta.data
    return (
      <Card className="p-6">
        <dl className="divide-y divide-borde text-sm">
          <Dato etiqueta={t('limites.jornadaSemanal')}>
            {t('limites.horasValor', { horas: formatNumber(limites.jornadaSemanalHoras) })}
          </Dato>
          <Dato etiqueta={t('limites.horasExtraSemanales')}>
            {t('limites.horasValor', { horas: formatNumber(limites.horasExtraSemanalesHoras) })}
          </Dato>
          <Dato etiqueta={t('limites.capturadoEn')}>{formatDateTime(limites.capturadoEn)}</Dato>
        </dl>
      </Card>
    )
  }

  return (
    <Lienzo>
      <Card className="p-4">
        <div className="max-w-xs">
          <Campo id={idAnio} etiqueta={t('limites.anio')}>
            <Select value={String(anio)} onValueChange={(valor) => alCambiarAnio(Number(valor))}>
              <SelectTrigger id={idAnio}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {aniosDisponibles(anio).map((opcion) => (
                  <SelectItem key={opcion} value={String(opcion)}>
                    {opcion}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        </div>
      </Card>

      <LienzoSeccion
        titulo={t('limites.etiquetaAnio', { anio })}
        acciones={
          consulta.data ? (
            <Button variant="secondary" onClick={() => setDialogoAbierto(true)}>
              {t('limites.cambiar')}
            </Button>
          ) : null
        }
      >
        {renderContenido()}
      </LienzoSeccion>

      <DialogoLimitesJornada
        abierto={dialogoAbierto}
        anio={anio}
        limitesActuales={consulta.data ?? null}
        alCerrar={() => setDialogoAbierto(false)}
      />
    </Lienzo>
  )
}

function Dato({ etiqueta, children }: { etiqueta: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <dt className="text-texto-suave">{etiqueta}</dt>
      <dd className="cifras text-right font-medium">{children}</dd>
    </div>
  )
}
