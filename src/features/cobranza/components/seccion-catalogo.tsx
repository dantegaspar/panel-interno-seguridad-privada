import { Plus } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { usePaquetes, usePlanes } from '@/entities/catalogo/hooks/use-catalogo'
import type { PlanCatalogo } from '@/entities/catalogo/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatCurrency, formatDate } from '@/utils/format'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCard,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ChipEstado } from '@/components/patterns/chip-estado'
import {
  EstadoCargandoTabla,
  EstadoError,
  EstadoSinPermiso,
  EstadoVacio,
  type ColumnaEsqueleto,
} from '@/components/patterns/estados'
import { Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'

import { DialogoAltaPaquete } from './dialogo-alta-paquete'
import { DialogoAltaPlan } from './dialogo-alta-plan'
import { DialogoCambiarPrecio, type ObjetivoCambioPrecio } from './dialogo-cambiar-precio'

const COLUMNAS_ESQUELETO_PLANES: ColumnaEsqueleto[] = [
  { forma: 'texto', nivel: 'principal' },
  { forma: 'texto', nivel: 'importante' },
  { forma: 'chip', nivel: 'secundaria' },
  { forma: 'cifra', nivel: 'principal' },
  { forma: 'texto', nivel: 'opcional' },
]

const COLUMNAS_ESQUELETO_PAQUETES: ColumnaEsqueleto[] = [
  { forma: 'texto', nivel: 'principal' },
  { forma: 'cifra', nivel: 'principal' },
  { forma: 'texto', nivel: 'secundaria' },
]

function describirCobertura(
  plan: PlanCatalogo,
  t: ReturnType<typeof useTranslation<'cobranza'>>['t'],
): string {
  if (plan.maximoFraccionamientos === null) {
    return t('planes.cubreDesde', { minimo: plan.minimoFraccionamientos })
  }
  if (plan.maximoFraccionamientos === plan.minimoFraccionamientos) {
    return t('planes.cubre', { minimo: plan.minimoFraccionamientos })
  }
  return t('planes.cubreRango', {
    minimo: plan.minimoFraccionamientos,
    maximo: plan.maximoFraccionamientos,
  })
}

interface SeccionCatalogoProps {
  puedeVer: boolean
  puedeGestionar: boolean
}

/** Catálogo real de planes y paquetes con su precio vigente, alta y cambio de precio. */
export function SeccionCatalogo({ puedeVer, puedeGestionar }: SeccionCatalogoProps) {
  const { t } = useTranslation('cobranza')
  const planesConsulta = usePlanes({ enabled: puedeVer })
  const paquetesConsulta = usePaquetes({ enabled: puedeVer })
  const [altaPlanAbierta, setAltaPlanAbierta] = useState(false)
  const [altaPaqueteAbierta, setAltaPaqueteAbierta] = useState(false)
  const [precioObjetivo, setPrecioObjetivo] = useState<ObjetivoCambioPrecio | null>(null)

  function renderPlanes(): ReactNode {
    if (planesConsulta.isPending) {
      return <EstadoCargandoTabla filas={4} columnas={COLUMNAS_ESQUELETO_PLANES} />
    }
    if (planesConsulta.isError) {
      if (isPermissionDenied(planesConsulta.error)) return <EstadoSinPermiso />
      return <EstadoError error={planesConsulta.error} alReintentar={() => void planesConsulta.refetch()} />
    }
    if (planesConsulta.data.length === 0) {
      return <EstadoVacio titulo={t('planes.vacioTitulo')} descripcion={t('planes.vacioDescripcion')} />
    }
    return (
      <div className="@container">
        <TableCard>
          <Table className="text-tabla">
            <TableHeader>
              <TableRow>
                <TableHead>{t('planes.columnas.plan')}</TableHead>
                <TableHead>{t('planes.columnas.cobertura')}</TableHead>
                <TableHead className="hidden @[42rem]:table-cell">{t('planes.columnas.guardias')}</TableHead>
                <TableHead className="text-right">{t('planes.columnas.precioVigente')}</TableHead>
                <TableHead className="hidden @[52rem]:table-cell">
                  {t('planes.columnas.vigenteDesde')}
                </TableHead>
                {puedeGestionar ? <TableHead className="w-36" /> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {planesConsulta.data.map((plan) => (
                <TableRow key={plan.id}>
                  <TableCell className="font-medium text-texto">{plan.nombre}</TableCell>
                  <TableCell className="text-texto-suave">{describirCobertura(plan, t)}</TableCell>
                  <TableCell className="hidden @[42rem]:table-cell">
                    <ChipEstado tono={plan.incluyeGuardias ? 'info' : 'neutro'}>
                      {plan.incluyeGuardias ? t('planes.incluyeGuardias') : t('planes.sinGuardias')}
                    </ChipEstado>
                  </TableCell>
                  <TableCell className="cifras text-right font-medium">
                    {formatCurrency(plan.precioVigente.precioEnCentavos / 100)}
                  </TableCell>
                  <TableCell className="hidden @[52rem]:table-cell text-texto-suave">
                    {formatDate(plan.precioVigente.vigenteDesde)}
                  </TableCell>
                  {puedeGestionar ? (
                    <TableCell className="text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setPrecioObjetivo({ tipo: 'plan', item: plan })}
                      >
                        {t('planes.cambiarPrecio')}
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      </div>
    )
  }

  function renderPaquetes(): ReactNode {
    if (paquetesConsulta.isPending) {
      return <EstadoCargandoTabla filas={3} columnas={COLUMNAS_ESQUELETO_PAQUETES} />
    }
    if (paquetesConsulta.isError) {
      if (isPermissionDenied(paquetesConsulta.error)) return <EstadoSinPermiso />
      return (
        <EstadoError error={paquetesConsulta.error} alReintentar={() => void paquetesConsulta.refetch()} />
      )
    }
    if (paquetesConsulta.data.length === 0) {
      return <EstadoVacio titulo={t('paquetes.vacioTitulo')} descripcion={t('paquetes.vacioDescripcion')} />
    }
    return (
      <div className="@container">
        <TableCard>
          <Table className="text-tabla">
            <TableHeader>
              <TableRow>
                <TableHead>{t('paquetes.columnas.paquete')}</TableHead>
                <TableHead className="text-right">{t('paquetes.columnas.precioVigente')}</TableHead>
                <TableHead className="hidden @[42rem]:table-cell">
                  {t('paquetes.columnas.vigenteDesde')}
                </TableHead>
                {puedeGestionar ? <TableHead className="w-36" /> : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {paquetesConsulta.data.map((paquete) => (
                <TableRow key={paquete.id}>
                  <TableCell className="font-medium text-texto">{paquete.nombre}</TableCell>
                  <TableCell className="cifras text-right font-medium">
                    {formatCurrency(paquete.precioVigente.precioEnCentavos / 100)}
                  </TableCell>
                  <TableCell className="hidden @[42rem]:table-cell text-texto-suave">
                    {formatDate(paquete.precioVigente.vigenteDesde)}
                  </TableCell>
                  {puedeGestionar ? (
                    <TableCell className="text-right">
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setPrecioObjetivo({ tipo: 'paquete', item: paquete })}
                      >
                        {t('paquetes.cambiarPrecio')}
                      </Button>
                    </TableCell>
                  ) : null}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
      </div>
    )
  }

  return (
    <Lienzo>
      <LienzoSeccion
        titulo={t('planes.titulo')}
        descripcion={
          planesConsulta.data ? t('planes.resumen', { count: planesConsulta.data.length }) : undefined
        }
        acciones={
          puedeGestionar ? (
            <Button onClick={() => setAltaPlanAbierta(true)}>
              <Plus aria-hidden />
              {t('planes.nuevo')}
            </Button>
          ) : null
        }
      >
        {renderPlanes()}
      </LienzoSeccion>

      <LienzoSeccion
        titulo={t('paquetes.titulo')}
        descripcion={
          paquetesConsulta.data ? t('paquetes.resumen', { count: paquetesConsulta.data.length }) : undefined
        }
        acciones={
          puedeGestionar ? (
            <Button variant="secondary" onClick={() => setAltaPaqueteAbierta(true)}>
              <Plus aria-hidden />
              {t('paquetes.nuevo')}
            </Button>
          ) : null
        }
      >
        {renderPaquetes()}
      </LienzoSeccion>

      <DialogoAltaPlan abierto={altaPlanAbierta} alCerrar={() => setAltaPlanAbierta(false)} />
      <DialogoAltaPaquete abierto={altaPaqueteAbierta} alCerrar={() => setAltaPaqueteAbierta(false)} />
      <DialogoCambiarPrecio objetivo={precioObjetivo} alCerrar={() => setPrecioObjetivo(null)} />
    </Lienzo>
  )
}
