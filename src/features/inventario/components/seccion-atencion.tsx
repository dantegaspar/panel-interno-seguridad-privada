import { Link } from '@tanstack/react-router'
import { useEffect, type ReactNode } from 'react'

import { useEstadoEquipo } from '@/entities/equipo/hooks/use-equipo'
import type { FraccionamientoAtencion } from '@/entities/equipo/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime, formatNumber } from '@/utils/format'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import {
  BarraProgreso,
  EstadoCargandoTarjetas,
  EstadoError,
  EstadoSinPermiso,
  EstadoVacio,
} from '@/components/patterns/estados'
import { LienzoSeccion } from '@/components/patterns/lienzo'
import { calcularTotalPaginas, Paginacion } from '@/components/patterns/paginacion'

interface SeccionAtencionProps {
  pagina: number
  alCambiarPagina: (pagina: number, replace?: boolean) => void
}

/**
 * Pestaña «Por atender»: revisa una página de fraccionamientos a la vez (límite de 10 consultas por minuto).
 * Una página vacía no significa que el resto esté bien: siempre se muestra el rango revisado y la paginación.
 */
export function SeccionAtencion({ pagina, alCambiarPagina }: SeccionAtencionProps) {
  const { t } = useTranslation('inventario')
  const consulta = useEstadoEquipo(pagina)
  const totalPaginas =
    consulta.data && !consulta.isError && consulta.data.total > 0
      ? calcularTotalPaginas(consulta.data.total, consulta.data.porPagina)
      : null
  const paginaFueraDeRango = totalPaginas !== null && !consulta.isPlaceholderData && pagina > totalPaginas

  useEffect(() => {
    if (!paginaFueraDeRango || totalPaginas === null) return
    alCambiarPagina(totalPaginas, true)
  }, [paginaFueraDeRango, totalPaginas, alCambiarPagina])

  function resumenPagina(): string | undefined {
    if (!consulta.data || consulta.data.total === 0) return undefined
    const { pagina: actual, porPagina, total, fraccionamientos } = consulta.data
    const desde = (actual - 1) * porPagina + 1
    const hasta = Math.min(total, actual * porPagina)
    const parteRevisados = t('resumen.atencionRevisados', {
      desde: formatNumber(desde),
      hasta: formatNumber(hasta),
      total: formatNumber(total),
    })
    const parteHallazgos =
      fraccionamientos.length === 0
        ? t('resumen.atencionSinHallazgos')
        : t('resumen.atencionHallazgos', { count: fraccionamientos.length })
    return `${parteRevisados} ${parteHallazgos}`
  }

  function renderContenido(): ReactNode {
    if (consulta.isPending) {
      return <EstadoCargandoTarjetas cantidad={3} contenido="definiciones" className="grid-cols-1" />
    }
    if (consulta.isError) {
      if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
      return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
    }
    if (consulta.data.total === 0) {
      return (
        <EstadoVacio
          titulo={t('atencion.vaciaTotalTitulo')}
          descripcion={t('atencion.vaciaTotalDescripcion')}
        />
      )
    }
    if (paginaFueraDeRango) {
      return <EstadoCargandoTarjetas cantidad={2} contenido="definiciones" className="grid-cols-1" />
    }

    const { fraccionamientos, porPagina, total } = consulta.data
    const desde = (consulta.data.pagina - 1) * porPagina + 1
    const hasta = Math.min(total, consulta.data.pagina * porPagina)
    const hayMasPaginas = totalPaginas !== null && totalPaginas > 1

    return (
      <div className="relative flex flex-col gap-4">
        {consulta.isFetching ? <BarraProgreso /> : null}

        {fraccionamientos.length === 0 ? (
          <EstadoVacio
            titulo={t('atencion.vaciaPaginaTitulo')}
            descripcion={[
              t('atencion.vaciaPaginaDescripcion', {
                desde: formatNumber(desde),
                hasta: formatNumber(hasta),
                total: formatNumber(total),
              }),
              hayMasPaginas ? t('atencion.vaciaPaginaSiguiente') : '',
            ]
              .filter(Boolean)
              .join(' ')}
          />
        ) : (
          <div className="flex flex-col gap-4">
            {fraccionamientos.map((item) => (
              <TarjetaFraccionamientoAtencion key={item.fraccionamientoId} fraccionamiento={item} />
            ))}
          </div>
        )}

        <Paginacion
          datos={{ pagina: consulta.data.pagina, porPagina, total }}
          alCambiarPagina={(nueva) => alCambiarPagina(nueva)}
        />
      </div>
    )
  }

  return <LienzoSeccion descripcion={resumenPagina()}>{renderContenido()}</LienzoSeccion>
}

function TarjetaFraccionamientoAtencion({ fraccionamiento }: { fraccionamiento: FraccionamientoAtencion }) {
  const { t } = useTranslation('inventario')
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">
          <Link
            to="/fraccionamientos/$fraccionamientoId"
            params={{ fraccionamientoId: fraccionamiento.fraccionamientoId }}
            className="text-marca-texto underline-offset-4 hover:underline focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-marca"
          >
            {fraccionamiento.nombreFraccionamiento}
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4 text-sm">
        {fraccionamiento.controladoresSinLatido.length > 0 ? (
          <GrupoAtencion
            titulo={t('atencion.controladoresSinLatido')}
            elementos={fraccionamiento.controladoresSinLatido.map((item) => ({
              id: item.controladorId,
              principal: item.nombreCaseta,
              detalle: item.ultimoLatidoEn
                ? t('atencion.ultimoLatido', { fecha: formatDateTime(item.ultimoLatidoEn) })
                : t('atencion.nuncaLatido'),
            }))}
          />
        ) : null}

        {fraccionamiento.certificadosPorVencer.length > 0 ? (
          <GrupoAtencion
            titulo={t('atencion.certificadosPorVencer')}
            elementos={fraccionamiento.certificadosPorVencer.map((item) => ({
              id: `${item.controladorId}-${item.venceEn}`,
              principal: item.nombreCaseta,
              detalle: t('atencion.venceEn', { fecha: formatDateTime(item.venceEn) }),
            }))}
          />
        ) : null}

        {fraccionamiento.lectoresConProblemas.length > 0 ? (
          <GrupoAtencion
            titulo={t('atencion.lectoresConProblemas')}
            elementos={fraccionamiento.lectoresConProblemas.map((item) => ({
              id: item.lectorId,
              principal: item.nombreCaseta,
              detalle: item.ultimoLatidoEn
                ? t('atencion.ultimoLatido', { fecha: formatDateTime(item.ultimoLatidoEn) })
                : t('atencion.nuncaLatido'),
            }))}
          />
        ) : null}

        {fraccionamiento.tabletsSinSincronizar.length > 0 ? (
          <GrupoAtencion
            titulo={t('atencion.tabletsSinSincronizar')}
            elementos={fraccionamiento.tabletsSinSincronizar.map((item) => ({
              id: item.tabletId,
              principal: item.nombreCaseta,
              detalle: item.ultimaSincronizacionEn
                ? t('atencion.ultimaSincronizacion', {
                    fecha: formatDateTime(item.ultimaSincronizacionEn),
                  })
                : t('atencion.nuncaSincronizacion'),
            }))}
          />
        ) : null}
      </CardContent>
    </Card>
  )
}

function GrupoAtencion({
  titulo,
  elementos,
}: {
  titulo: string
  elementos: readonly { id: string; principal: string; detalle: string }[]
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className="text-xs font-medium text-texto-suave">{titulo}</h3>
      <ul className="divide-y divide-borde rounded-lg border border-borde">
        {elementos.map((elemento) => (
          <li key={elemento.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
            <span className="font-medium text-texto">{elemento.principal}</span>
            <span className="text-xs text-texto-suave">{elemento.detalle}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
