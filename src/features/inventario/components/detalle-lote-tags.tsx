import { useState, type ReactNode } from 'react'

import { useEntregasLote } from '@/entities/equipo/hooks/use-equipo'
import type { LoteTags } from '@/entities/equipo/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime, formatNumber } from '@/utils/format'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { EstadoCargandoLista, EstadoError, EstadoSinPermiso } from '@/components/patterns/estados'
import { Paginacion } from '@/components/patterns/paginacion'

import { DialogoEntregarTags } from './dialogo-lote-tags'

interface DetalleLoteTagsProps {
  lote: LoteTags | null
  nombresFraccionamientos: ReadonlyMap<string, string>
  alCerrar: () => void
}

/** Hoja lateral con el detalle de un lote de tags, sus entregas paginadas y el diálogo para entregar. */
export function DetalleLoteTags({ lote, nombresFraccionamientos, alCerrar }: DetalleLoteTagsProps) {
  return (
    <Sheet open={lote !== null} onOpenChange={(abierto) => !abierto && alCerrar()}>
      {lote ? (
        <HojaLoteAbierta key={lote.id} lote={lote} nombresFraccionamientos={nombresFraccionamientos} />
      ) : null}
    </Sheet>
  )
}

function HojaLoteAbierta({
  lote,
  nombresFraccionamientos,
}: {
  lote: LoteTags
  nombresFraccionamientos: ReadonlyMap<string, string>
}) {
  const { t } = useTranslation('inventario')
  const [entregaAbierta, setEntregaAbierta] = useState(false)
  const [paginaEntregas, setPaginaEntregas] = useState(1)
  const [ajusteLocal, setAjusteLocal] = useState<{ base: number; valor: number } | null>(null)
  const entregas = useEntregasLote(lote.id, paginaEntregas)

  const disponibles =
    ajusteLocal && ajusteLocal.base === lote.disponibles ? ajusteLocal.valor : lote.disponibles
  const entregados = lote.cantidad - disponibles
  const loteVisible = { ...lote, disponibles, entregados }

  return (
    <>
      <SheetContent className="max-w-lg">
        <SheetHeader>
          <SheetTitle className="pr-8 leading-snug">{lote.proveedor}</SheetTitle>
          <SheetDescription>{lote.tipoDeTag}</SheetDescription>
        </SheetHeader>

        <div className="flex flex-col gap-6">
          <dl className="divide-y divide-borde text-sm">
            <Dato etiqueta={t('fichaLote.proveedor')}>{loteVisible.proveedor}</Dato>
            <Dato etiqueta={t('fichaLote.tipoDeTag')}>{loteVisible.tipoDeTag}</Dato>
            <Dato etiqueta={t('fichaLote.cantidad')}>
              <span className="cifras">{formatNumber(loteVisible.cantidad)}</span>
            </Dato>
            <Dato etiqueta={t('fichaLote.entregados')}>
              <span className="cifras">{formatNumber(loteVisible.entregados)}</span>
            </Dato>
            <Dato etiqueta={t('fichaLote.disponibles')}>
              <span className="cifras">{formatNumber(loteVisible.disponibles)}</span>
            </Dato>
            <Dato etiqueta={t('fichaLote.creadoEn')}>{formatDateTime(loteVisible.creadoEn)}</Dato>
          </dl>

          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold">{t('fichaLote.entregas')}</h3>
              <Button
                size="sm"
                disabled={loteVisible.disponibles <= 0}
                onClick={() => setEntregaAbierta(true)}
              >
                {t('acciones.entregarTags')}
              </Button>
            </div>

            <ListaEntregas
              consulta={entregas}
              nombresFraccionamientos={nombresFraccionamientos}
              alCambiarPagina={setPaginaEntregas}
            />
          </section>
        </div>
      </SheetContent>

      <DialogoEntregarTags
        lote={loteVisible}
        abierto={entregaAbierta}
        alCerrar={() => setEntregaAbierta(false)}
        alEntregar={(nuevosDisponibles) =>
          setAjusteLocal({ base: lote.disponibles, valor: nuevosDisponibles })
        }
      />
    </>
  )
}

function ListaEntregas({
  consulta,
  nombresFraccionamientos,
  alCambiarPagina,
}: {
  consulta: ReturnType<typeof useEntregasLote>
  nombresFraccionamientos: ReadonlyMap<string, string>
  alCambiarPagina: (pagina: number) => void
}) {
  const { t } = useTranslation('inventario')
  if (consulta.isPending) return <EstadoCargandoLista filas={3} derecha="cifra" />
  if (consulta.isError) {
    if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
    return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
  }
  if (consulta.data.total === 0) {
    return <p className="text-sm text-texto-suave">{t('fichaLote.sinEntregas')}</p>
  }

  return (
    <div className="flex flex-col gap-3">
      <ul className="divide-y divide-borde rounded-xl border border-borde">
        {consulta.data.entregas.map((entrega) => (
          <li key={entrega.id} className="flex items-center justify-between gap-3 p-3 text-sm">
            <div className="flex min-w-0 flex-col">
              <span className="truncate font-medium text-texto">
                {nombresFraccionamientos.get(entrega.fraccionamientoId) ?? entrega.fraccionamientoId}
              </span>
              <span className="text-xs text-texto-tenue">{formatDateTime(entrega.entregadaEn)}</span>
            </div>
            <span className="cifras shrink-0 font-medium">
              {t('fichaLote.cantidadEntregada', { count: entrega.cantidad })}
            </span>
          </li>
        ))}
      </ul>
      {consulta.data.total > consulta.data.porPagina ? (
        <Paginacion
          datos={{
            pagina: consulta.data.pagina,
            porPagina: consulta.data.porPagina,
            total: consulta.data.total,
          }}
          alCambiarPagina={alCambiarPagina}
        />
      ) : null}
    </div>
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
