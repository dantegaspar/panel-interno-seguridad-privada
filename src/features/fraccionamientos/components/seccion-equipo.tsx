import { Unplug } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'

import { useListaEquiposFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import type {
  EquipoFraccionamiento,
  EstadoEquipoFraccionamiento,
} from '@/entities/fraccionamiento-empresa/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDate } from '@/utils/format'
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
import { CeldaDoble } from '@/components/patterns/listado-maqueta'
import { calcularTotalPaginas, Paginacion } from '@/components/patterns/paginacion'

import { DialogoDesconectarEquipo } from './dialogo-desconectar-equipo'

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'identidad', nivel: 'principal' },
  { forma: 'texto', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'chip', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
]

const TONO_POR_ESTADO: Record<EstadoEquipoFraccionamiento, TonoEstado> = {
  en_almacen: 'neutro',
  asignado: 'info',
  instalado: 'exito',
  en_reparacion: 'aviso',
  devuelto: 'neutro',
  perdido: 'peligro',
  vendido: 'neutro',
  dado_de_baja: 'neutro',
}

interface SeccionEquipoProps {
  fraccionamientoId: string
  fraccionamientoActivo: boolean
  puedeDesconectar: boolean
  pagina: number
  alCambiarPagina: (pagina: number, reemplazar?: boolean) => void
}

/** Pestaña Equipo: aparatos de la empresa asignados al fraccionamiento, paginados y con desconexión en baja. */
export function SeccionEquipo({
  fraccionamientoId,
  fraccionamientoActivo,
  puedeDesconectar,
  pagina,
  alCambiarPagina,
}: SeccionEquipoProps) {
  const { t } = useTranslation('fraccionamientos')
  const [equipoADesconectar, setEquipoADesconectar] = useState<EquipoFraccionamiento | null>(null)
  const consulta = useListaEquiposFraccionamiento(fraccionamientoId, pagina)

  const totalPaginas =
    consulta.data && !consulta.isError && consulta.data.total > 0
      ? calcularTotalPaginas(consulta.data.total, consulta.data.porPagina)
      : null
  const paginaFueraDeRango = totalPaginas !== null && !consulta.isPlaceholderData && pagina > totalPaginas

  useEffect(() => {
    if (!paginaFueraDeRango || totalPaginas === null) return
    alCambiarPagina(totalPaginas, true)
  }, [paginaFueraDeRango, totalPaginas, alCambiarPagina])

  const mostrarColumnaAcciones = puedeDesconectar && !fraccionamientoActivo

  function renderContenido(): ReactNode {
    if (consulta.isPending) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
    }
    if (consulta.isError) {
      if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
      return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
    }
    if (consulta.data.total === 0) {
      return <EstadoVacio titulo={t('equipos.vacioTitulo')} descripcion={t('equipos.vacioDescripcion')} />
    }
    if (paginaFueraDeRango || consulta.data.equipos.length === 0) {
      return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
    }

    const { equipos, porPagina, total } = consulta.data
    return (
      <div className="@container flex flex-col gap-4">
        <TableCard className="relative">
          {consulta.isFetching ? <BarraProgreso /> : null}
          <Table className="text-tabla">
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-44">{t('equipos.columnas.equipo')}</TableHead>
                <TableHead className="hidden @[40rem]:table-cell">{t('equipos.columnas.serie')}</TableHead>
                <TableHead className="hidden @[52rem]:table-cell">
                  {t('equipos.columnas.modalidad')}
                </TableHead>
                <TableHead>{t('equipos.columnas.estado')}</TableHead>
                <TableHead className="hidden @[52rem]:table-cell">{t('equipos.columnas.entrega')}</TableHead>
                {mostrarColumnaAcciones ? (
                  <TableHead className="text-right">
                    <span className="sr-only">{t('equipos.columnas.acciones')}</span>
                  </TableHead>
                ) : null}
              </TableRow>
            </TableHeader>
            <TableBody>
              {equipos.map((equipo) => {
                const desconectable =
                  mostrarColumnaAcciones &&
                  equipo.estado !== 'vendido' &&
                  equipo.tipo !== 'centinela' &&
                  equipo.estado !== 'devuelto' &&
                  equipo.estado !== 'perdido' &&
                  equipo.estado !== 'dado_de_baja'
                return (
                  <TableRow key={equipo.id}>
                    <TableCell className="min-w-44">
                      <CeldaDoble
                        principal={t(`equipos.tipo.${equipo.tipo}`)}
                        secundario={`${equipo.modelo} · ${equipo.numeroSerie}`}
                      />
                    </TableCell>
                    <TableCell className="cifras hidden @[40rem]:table-cell">{equipo.numeroSerie}</TableCell>
                    <TableCell className="hidden @[52rem]:table-cell">
                      {equipo.modalidad
                        ? t(`equipos.modalidad.${equipo.modalidad}`)
                        : t('equipos.sinModalidad')}
                    </TableCell>
                    <TableCell>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <ChipEstado tono={TONO_POR_ESTADO[equipo.estado]}>
                          {t(`equipos.estado.${equipo.estado}`)}
                        </ChipEstado>
                        {equipo.estaPorRecuperar ? (
                          <ChipEstado tono="aviso">{t('equipos.porRecuperar')}</ChipEstado>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell className="hidden @[52rem]:table-cell">
                      {equipo.fechaDeEntrega ? formatDate(equipo.fechaDeEntrega) : t('equipos.sinFecha')}
                    </TableCell>
                    {mostrarColumnaAcciones ? (
                      <TableCell className="text-right">
                        {desconectable ? (
                          <Button
                            variant="dangerSoft"
                            size="sm"
                            onClick={() => setEquipoADesconectar(equipo)}
                          >
                            <Unplug aria-hidden />
                            {t('equipos.desconectar')}
                          </Button>
                        ) : null}
                      </TableCell>
                    ) : null}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </TableCard>
        <Paginacion
          datos={{ pagina: consulta.data.pagina, porPagina, total }}
          alCambiarPagina={(nuevaPagina) => alCambiarPagina(nuevaPagina)}
        />
      </div>
    )
  }

  return (
    <>
      <LienzoSeccion
        descripcion={consulta.data ? t('equipos.total', { count: consulta.data.total }) : undefined}
      >
        {renderContenido()}
      </LienzoSeccion>
      <DialogoDesconectarEquipo
        fraccionamientoId={fraccionamientoId}
        equipo={equipoADesconectar}
        alCerrar={() => setEquipoADesconectar(null)}
      />
    </>
  )
}
