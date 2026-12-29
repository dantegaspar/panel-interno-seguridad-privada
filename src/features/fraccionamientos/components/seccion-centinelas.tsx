import { Plus, Trash2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { useListaCentinelas } from '@/entities/instalacion/hooks/use-instalacion'
import type { CentinelaInstalado, EstadoCentinela } from '@/entities/instalacion/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDateTime } from '@/utils/format'
import { Alert } from '@/components/ui/alert'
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
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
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

import { DialogoAltaCentinela } from './dialogo-alta-centinela'
import { DialogoBajaCentinela } from './dialogo-baja-centinela'

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'texto', nivel: 'principal' },
  { forma: 'chip', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'accion', nivel: 'importante' },
]

const TONO_POR_ESTADO: Record<EstadoCentinela, TonoEstado> = {
  fuera_de_servicio: 'neutro',
  disponible: 'exito',
  en_rondin: 'info',
  en_revision: 'info',
  cargando: 'aviso',
}

function resolverPaginaEfectiva(
  paginaSolicitada: number,
  ultimaPaginacion: { total: number; porPagina: number } | null,
): number {
  if (!ultimaPaginacion || ultimaPaginacion.total <= 0) return paginaSolicitada
  const totalPaginas = calcularTotalPaginas(ultimaPaginacion.total, ultimaPaginacion.porPagina)
  return paginaSolicitada > totalPaginas ? totalPaginas : paginaSolicitada
}

function extraerPaginacionActual(consulta: ReturnType<typeof useListaCentinelas>) {
  if (!consulta.data || consulta.isError || consulta.isPlaceholderData) return null
  return { total: consulta.data.total, porPagina: consulta.data.porPagina }
}

function mismaPaginacion(
  anterior: { total: number; porPagina: number } | null,
  actual: { total: number; porPagina: number },
): boolean {
  return anterior?.total === actual.total && anterior?.porPagina === actual.porPagina
}

interface SeccionCentinelasProps {
  fraccionamientoId: string
  fraccionamientoActivo: boolean
  puedeVer: boolean
}

/** Sección de Centinelas vigentes dentro de la pestaña Instalación de un fraccionamiento. */
export function SeccionCentinelas({
  fraccionamientoId,
  fraccionamientoActivo,
  puedeVer,
}: SeccionCentinelasProps) {
  const { t } = useTranslation('instalacion')
  const [paginaSolicitada, setPaginaSolicitada] = useState(1)
  const [ultimaPaginacion, setUltimaPaginacion] = useState<{ total: number; porPagina: number } | null>(null)
  const [altaAbierta, setAltaAbierta] = useState(false)
  const [avisoAltaVisible, setAvisoAltaVisible] = useState(false)
  const [centinelaParaBaja, setCentinelaParaBaja] = useState<CentinelaInstalado | null>(null)

  const pagina = resolverPaginaEfectiva(paginaSolicitada, ultimaPaginacion)
  const consulta = useListaCentinelas(fraccionamientoId, pagina, { enabled: puedeVer })

  const paginacionActual = extraerPaginacionActual(consulta)
  if (paginacionActual && !mismaPaginacion(ultimaPaginacion, paginacionActual)) {
    setUltimaPaginacion(paginacionActual)
    // Si una baja dejó vacía la última página, la pedida también baja: con otra alta no salta de regreso.
    setPaginaSolicitada(resolverPaginaEfectiva(paginaSolicitada, paginacionActual))
  }

  if (!puedeVer) return <EstadoSinPermiso />

  const total = consulta.data?.total ?? 0
  const descripcion = consulta.data ? t('centinelas.resumen', { count: total }) : undefined

  return (
    <>
      <LienzoSeccion
        titulo={t('centinelas.titulo')}
        descripcion={descripcion}
        acciones={
          fraccionamientoActivo && total > 0 ? (
            <Button size="sm" onClick={() => setAltaAbierta(true)}>
              <Plus aria-hidden />
              {t('centinelas.agregar')}
            </Button>
          ) : null
        }
      >
        <div className="flex flex-col gap-4">
          {avisoAltaVisible ? <Alert tone="info">{t('centinelas.avisoAltaExitosa')}</Alert> : null}
          <ContenidoCentinelas
            consulta={consulta}
            fraccionamientoActivo={fraccionamientoActivo}
            alAbrirAlta={() => setAltaAbierta(true)}
            alPedirBaja={setCentinelaParaBaja}
            alCambiarPagina={setPaginaSolicitada}
          />
        </div>
      </LienzoSeccion>

      <DialogoAltaCentinela
        fraccionamientoId={fraccionamientoId}
        abierto={altaAbierta}
        alCompletarAlta={() => setAvisoAltaVisible(true)}
        alCerrar={() => setAltaAbierta(false)}
      />
      <DialogoBajaCentinela
        fraccionamientoId={fraccionamientoId}
        centinela={centinelaParaBaja}
        alCerrar={() => setCentinelaParaBaja(null)}
      />
    </>
  )
}

function ContenidoCentinelas({
  consulta,
  fraccionamientoActivo,
  alAbrirAlta,
  alPedirBaja,
  alCambiarPagina,
}: {
  consulta: ReturnType<typeof useListaCentinelas>
  fraccionamientoActivo: boolean
  alAbrirAlta: () => void
  alPedirBaja: (centinela: CentinelaInstalado) => void
  alCambiarPagina: (pagina: number) => void
}): ReactNode {
  const { t } = useTranslation('instalacion')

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
        titulo={t('centinelas.vacioTitulo')}
        descripcion={t('centinelas.vacioDescripcion')}
        accion={
          fraccionamientoActivo ? (
            <Button onClick={alAbrirAlta}>
              <Plus aria-hidden />
              {t('centinelas.agregar')}
            </Button>
          ) : null
        }
      />
    )
  }
  if (consulta.data.centinelas.length === 0) {
    return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
  }

  const { centinelas, porPagina, total } = consulta.data
  return (
    <div className="@container flex flex-col gap-4">
      <TableCard className="relative">
        {consulta.isFetching ? <BarraProgreso /> : null}
        <Table className="text-tabla">
          <TableHeader>
            <TableRow>
              <TableHead>{t('centinelas.columnas.nombre')}</TableHead>
              <TableHead className="hidden @[36rem]:table-cell">{t('centinelas.columnas.estado')}</TableHead>
              <TableHead className="hidden @[40rem]:table-cell">{t('centinelas.columnas.desde')}</TableHead>
              <TableHead className="hidden @[52rem]:table-cell">{t('centinelas.columnas.equipo')}</TableHead>
              <TableHead className="text-right">
                <span className="sr-only">{t('centinelas.columnas.acciones')}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {centinelas.map((centinela) => {
              const textoEquipo = centinela.equipo
                ? t('centinelas.equipoDetalle', {
                    modelo: centinela.equipo.modelo,
                    serie: centinela.equipo.numeroSerie,
                  })
                : t('centinelas.sinEquipo')
              const estado = (
                <ChipEstado tono={TONO_POR_ESTADO[centinela.estado]}>
                  {t(`centinelas.estado.${centinela.estado}`)}
                </ChipEstado>
              )
              return (
                <TableRow key={centinela.id}>
                  <TableCell className="min-w-36 font-medium text-texto">
                    {centinela.nombre}
                    <span className="cifras block text-xs font-normal text-texto-suave @[52rem]:hidden">
                      {textoEquipo}
                    </span>
                    <span className="mt-1.5 block @[36rem]:hidden">{estado}</span>
                  </TableCell>
                  <TableCell className="hidden @[36rem]:table-cell">{estado}</TableCell>
                  <TableCell className="hidden @[40rem]:table-cell">
                    {formatDateTime(centinela.estadoCambiadoEn)}
                  </TableCell>
                  <TableCell className="cifras hidden @[52rem]:table-cell">{textoEquipo}</TableCell>
                  {/* También en un fraccionamiento dado de baja: hay que retirar el Centinela para devolver su equipo. */}
                  <TableCell className="text-right">
                    <Button
                      variant="dangerSoft"
                      size="sm"
                      aria-label={t('centinelas.darDeBajaEtiqueta', { nombre: centinela.nombre })}
                      onClick={() => alPedirBaja(centinela)}
                    >
                      <Trash2 aria-hidden />
                      {t('centinelas.darDeBaja')}
                    </Button>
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
