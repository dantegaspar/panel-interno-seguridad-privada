import { Link } from '@tanstack/react-router'
import { useState, type ReactNode } from 'react'

import { useListaGuardiasFraccionamiento } from '@/entities/guardia-empresa/hooks/use-guardia-empresa'
import type { GuardiaFraccionamiento } from '@/entities/guardia-empresa/types'
import { useSesion } from '@/entities/sesion/hooks/use-sesion'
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
import { ChipEstado } from '@/components/patterns/chip-estado'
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

import { SeccionGuardiasFicha } from './seccion-guardias-ficha'
import { SeccionGuardiasPin } from './seccion-guardias-pin'

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'texto', nivel: 'principal' },
  { forma: 'chip', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'accion', nivel: 'accion' },
]

/** Guardias vigentes de un fraccionamiento: consulta, ficha y restablecimiento de PIN. */
export function SeccionGuardias({ fraccionamientoId }: { fraccionamientoId: string }) {
  const { t } = useTranslation('guardias')
  const { data: sesion } = useSesion()
  const papeles = sesion?.papeles ?? []
  const puedeVer =
    papeles.includes('direccion') || papeles.includes('coordinacion_guardias') || papeles.includes('soporte')

  if (!puedeVer) {
    return (
      <LienzoSeccion titulo={t('seccionFraccionamiento.titulo')}>
        <EstadoSinPermiso />
      </LienzoSeccion>
    )
  }

  return (
    <ListaGuardiasFraccionamiento
      key={fraccionamientoId}
      fraccionamientoId={fraccionamientoId}
      puedeAsignar={papeles.includes('direccion') || papeles.includes('coordinacion_guardias')}
    />
  )
}

function ListaGuardiasFraccionamiento({
  fraccionamientoId,
  puedeAsignar,
}: {
  fraccionamientoId: string
  puedeAsignar: boolean
}) {
  const { t } = useTranslation('guardias')
  const [pagina, setPagina] = useState(1)
  const [guardiaFichaId, setGuardiaFichaId] = useState<string | null>(null)
  const [guardiaPin, setGuardiaPin] = useState<GuardiaFraccionamiento | null>(null)

  const consulta = useListaGuardiasFraccionamiento(fraccionamientoId, pagina)
  const totalPaginas =
    consulta.data && !consulta.isError && consulta.data.total > 0
      ? calcularTotalPaginas(consulta.data.total, consulta.data.porPagina)
      : null
  const paginaActiva = totalPaginas !== null && pagina > totalPaginas ? totalPaginas : pagina

  function renderContenido(): ReactNode {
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
          titulo={t('seccionFraccionamiento.vaciaTitulo')}
          descripcion={t('seccionFraccionamiento.vaciaDescripcion')}
        />
      )
    }

    const { guardias, porPagina, total } = consulta.data
    return (
      <div className="@container flex flex-col gap-4">
        <TableCard className="relative">
          {consulta.isFetching ? <BarraProgreso /> : null}
          <Table className="text-tabla">
            <TableHeader>
              <TableRow>
                <TableHead className="min-w-36">{t('seccionFraccionamiento.columnas.nombre')}</TableHead>
                <TableHead className="hidden @[36rem]:table-cell">
                  {t('seccionFraccionamiento.columnas.plantilla')}
                </TableHead>
                <TableHead className="hidden @[52rem]:table-cell">
                  {t('seccionFraccionamiento.columnas.cuenta')}
                </TableHead>
                <TableHead className="hidden @[52rem]:table-cell">
                  {t('seccionFraccionamiento.columnas.altaEn')}
                </TableHead>
                <TableHead className="text-right">
                  <span className="sr-only">{t('seccionFraccionamiento.columnas.acciones')}</span>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {guardias.map((guardia) => (
                <TableRow key={guardia.id}>
                  <TableCell className="min-w-36 font-medium">{guardia.nombre}</TableCell>
                  <TableCell className="hidden @[36rem]:table-cell">
                    <ChipEstado tono={guardia.estaEnLaPlantilla ? 'info' : 'neutro'}>
                      {guardia.estaEnLaPlantilla
                        ? t('seccionFraccionamiento.enPlantilla')
                        : t('seccionFraccionamiento.fueraPlantilla')}
                    </ChipEstado>
                  </TableCell>
                  <TableCell className="hidden @[52rem]:table-cell">
                    {guardia.tieneCuenta
                      ? t('seccionFraccionamiento.conCuenta')
                      : t('seccionFraccionamiento.sinCuenta')}
                  </TableCell>
                  <TableCell className="hidden @[52rem]:table-cell">
                    {formatDateTime(guardia.creadoEn)}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex flex-col items-end gap-2 @[36rem]:flex-row">
                      <Button size="sm" variant="secondary" onClick={() => setGuardiaFichaId(guardia.id)}>
                        {t('seccionFraccionamiento.verFicha')}
                      </Button>
                      <Button size="sm" variant="secondary" onClick={() => setGuardiaPin(guardia)}>
                        {t('seccionFraccionamiento.restablecerPin')}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TableCard>
        <Paginacion datos={{ pagina: paginaActiva, porPagina, total }} alCambiarPagina={setPagina} />
      </div>
    )
  }

  return (
    <LienzoSeccion
      titulo={t('seccionFraccionamiento.titulo')}
      descripcion={
        consulta.data ? t('seccionFraccionamiento.resumen', { count: consulta.data.total }) : undefined
      }
      acciones={
        puedeAsignar ? (
          <Button size="sm" asChild>
            <Link to="/guardias" search={{ seccion: 'plantilla' }}>
              {t('seccionFraccionamiento.asignarDesdePlantilla')}
            </Link>
          </Button>
        ) : null
      }
    >
      {renderContenido()}
      <SeccionGuardiasFicha
        fraccionamientoId={fraccionamientoId}
        guardiaId={guardiaFichaId}
        alCerrar={() => setGuardiaFichaId(null)}
      />
      <SeccionGuardiasPin
        fraccionamientoId={fraccionamientoId}
        guardia={guardiaPin}
        alCerrar={() => setGuardiaPin(null)}
      />
    </LienzoSeccion>
  )
}
