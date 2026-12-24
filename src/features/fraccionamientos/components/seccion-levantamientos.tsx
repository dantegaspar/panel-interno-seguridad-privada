import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'

import type { CasetaInstalada } from '@/entities/instalacion/types'
import { useListaLevantamientos } from '@/entities/orden-servicio/hooks/use-orden-servicio'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/utils/format'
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
import {
  BarraProgreso,
  EstadoCargandoTabla,
  EstadoError,
  EstadoSinPermiso,
  EstadoVacio,
  type ColumnaEsqueleto,
} from '@/components/patterns/estados'
import { LienzoSeccion } from '@/components/patterns/lienzo'
import { calcularTotalPaginas, Paginacion } from '@/components/patterns/paginacion'

import { DialogoLevantamiento } from './dialogo-levantamiento'

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'texto', nivel: 'principal' },
  { forma: 'texto', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'texto', nivel: 'opcional' },
  { forma: 'cifra', nivel: 'importante' },
]

function resolverPaginaEfectiva(
  paginaSolicitada: number,
  ultimaPaginacion: { total: number; porPagina: number } | null,
): number {
  if (!ultimaPaginacion || ultimaPaginacion.total <= 0) return paginaSolicitada
  const totalPaginas = calcularTotalPaginas(ultimaPaginacion.total, ultimaPaginacion.porPagina)
  return paginaSolicitada > totalPaginas ? totalPaginas : paginaSolicitada
}

function extraerPaginacionActual(consulta: ReturnType<typeof useListaLevantamientos>) {
  if (!consulta.data || consulta.isError || consulta.isPlaceholderData) return null
  return { total: consulta.data.total, porPagina: consulta.data.porPagina }
}

function mismaPaginacion(
  anterior: { total: number; porPagina: number } | null,
  actual: { total: number; porPagina: number },
): boolean {
  return anterior?.total === actual.total && anterior?.porPagina === actual.porPagina
}

interface SeccionLevantamientosProps {
  fraccionamientoId: string
  fraccionamientoActivo: boolean
  casetas: readonly CasetaInstalada[]
}

/** Sección de levantamientos dentro de la pestaña Instalación de un fraccionamiento. */
export function SeccionLevantamientos({
  fraccionamientoId,
  fraccionamientoActivo,
  casetas,
}: SeccionLevantamientosProps) {
  const { t } = useTranslation('ordenes')
  const [paginaSolicitada, setPaginaSolicitada] = useState(1)
  const [ultimaPaginacion, setUltimaPaginacion] = useState<{ total: number; porPagina: number } | null>(null)
  const [dialogoAbierto, setDialogoAbierto] = useState(false)

  const pagina = resolverPaginaEfectiva(paginaSolicitada, ultimaPaginacion)
  const consulta = useListaLevantamientos(fraccionamientoId, pagina)

  const paginacionActual = extraerPaginacionActual(consulta)
  if (paginacionActual && !mismaPaginacion(ultimaPaginacion, paginacionActual)) {
    setUltimaPaginacion(paginacionActual)
  }

  const nombresCaseta = useMemo(() => new Map(casetas.map((caseta) => [caseta.id, caseta.nombre])), [casetas])
  const total = consulta.data?.total ?? 0
  const descripcion = consulta.data ? t('levantamientos.resumen', { count: total }) : undefined

  return (
    <>
      <LienzoSeccion
        titulo={t('levantamientos.titulo')}
        descripcion={descripcion}
        acciones={
          <AccionRegistrarLevantamiento
            visible={fraccionamientoActivo && total > 0}
            alAbrir={() => setDialogoAbierto(true)}
          />
        }
      >
        <ContenidoLevantamientos
          consulta={consulta}
          fraccionamientoActivo={fraccionamientoActivo}
          nombresCaseta={nombresCaseta}
          alAbrirDialogo={() => setDialogoAbierto(true)}
          alCambiarPagina={setPaginaSolicitada}
        />
      </LienzoSeccion>

      <DialogoLevantamiento
        fraccionamientoId={fraccionamientoId}
        casetas={casetas}
        abierto={dialogoAbierto}
        alCerrar={() => setDialogoAbierto(false)}
      />
    </>
  )
}

function AccionRegistrarLevantamiento({ visible, alAbrir }: { visible: boolean; alAbrir: () => void }) {
  const { t } = useTranslation('ordenes')
  if (!visible) return null
  return (
    <Button size="sm" onClick={alAbrir}>
      <Plus aria-hidden />
      {t('levantamientos.registrar')}
    </Button>
  )
}

function ContenidoLevantamientos({
  consulta,
  fraccionamientoActivo,
  nombresCaseta,
  alAbrirDialogo,
  alCambiarPagina,
}: {
  consulta: ReturnType<typeof useListaLevantamientos>
  fraccionamientoActivo: boolean
  nombresCaseta: ReadonlyMap<string, string>
  alAbrirDialogo: () => void
  alCambiarPagina: (pagina: number) => void
}) {
  const { t } = useTranslation('ordenes')

  if (consulta.isPending) {
    return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
  }
  if (consulta.isError) {
    if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
    return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
  }
  if (consulta.data.total === 0) {
    return (
      <EstadoVacio
        titulo={t('levantamientos.vacioTitulo')}
        descripcion={t('levantamientos.vacioDescripcion')}
        accion={
          fraccionamientoActivo ? (
            <Button onClick={alAbrirDialogo}>
              <Plus aria-hidden />
              {t('levantamientos.registrar')}
            </Button>
          ) : null
        }
      />
    )
  }
  if (consulta.data.levantamientos.length === 0) {
    return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
  }

  const { levantamientos, porPagina, total } = consulta.data
  return (
    <div className="@container flex flex-col gap-4">
      <TableCard className="relative">
        {consulta.isFetching ? <BarraProgreso /> : null}
        <Table className="text-tabla">
          <TableHeader>
            <TableRow>
              <TableHead>{t('levantamientos.columnas.fecha')}</TableHead>
              <TableHead>{t('levantamientos.columnas.caseta')}</TableHead>
              <TableHead className="hidden @[40rem]:table-cell">
                {t('levantamientos.columnas.marcaPluma')}
              </TableHead>
              <TableHead className="hidden @[52rem]:table-cell">
                {t('levantamientos.columnas.tipoRed')}
              </TableHead>
              <TableHead className="hidden @[72rem]:table-cell">
                {t('levantamientos.columnas.electricidad')}
              </TableHead>
              <TableHead className="text-right">{t('levantamientos.columnas.distancia')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {levantamientos.map((levantamiento) => {
              const casetaTexto =
                levantamiento.casetaId === null
                  ? t('levantamientos.sinCaseta')
                  : (nombresCaseta.get(levantamiento.casetaId) ?? t('levantamientos.casetaDesconocida'))
              return (
                <TableRow key={levantamiento.id}>
                  <TableCell>{formatDateTime(levantamiento.creadoEn)}</TableCell>
                  <TableCell>{casetaTexto}</TableCell>
                  <TableCell className="hidden @[40rem]:table-cell">{levantamiento.marcaPluma}</TableCell>
                  <TableCell className="hidden @[52rem]:table-cell">
                    {t(`levantamientos.tipoRed.${levantamiento.tipoRed}`)}
                  </TableCell>
                  <TableCell className="hidden @[72rem]:table-cell">{levantamiento.electricidad}</TableCell>
                  <TableCell className="cifras text-right">
                    {t('levantamientos.distanciaValor', { metros: levantamiento.distanciaLecturaMetros })}
                  </TableCell>
                </TableRow>
              )
            })}
          </TableBody>
        </Table>
      </TableCard>
      <Paginacion
        datos={{ pagina: consulta.data.pagina, porPagina, total }}
        alCambiarPagina={alCambiarPagina}
      />
    </div>
  )
}
