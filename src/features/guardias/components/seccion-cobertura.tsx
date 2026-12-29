import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useId, useMemo, useState, type ReactNode } from 'react'

import { useOpcionesFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useCasetasInstalacion } from '@/entities/instalacion/hooks/use-instalacion'
import { useCoberturaFraccionamiento } from '@/entities/jornada/hooks/use-jornada'
import { ZONA_HORARIA_CENTRO_MX, type CoberturaDia } from '@/entities/jornada/types'
import {
  construirMapaCasetasVisibles,
  esFechaValida,
  fechaHoyEnZona,
  formatearDiaSemanaCorto,
  formatearHoraEnZona,
  formatearHoraFinHueco,
  sumarDiasFecha,
} from '@/entities/jornada/utils/fechas-y-nombres'
import type { Papel } from '@/entities/sesion/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDayMonth } from '@/utils/format'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  VALOR_SELECT_VACIO,
  valorDesdeSelect,
  valorParaSelect,
} from '@/components/ui/select'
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
import { Campo } from '@/components/patterns/formulario'
import { Lienzo, LienzoSeccion } from '@/components/patterns/lienzo'

const DIAS_POR_SEMANA = 7

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'texto', nivel: 'principal' },
  { forma: 'chip', nivel: 'importante' },
  { forma: 'chip', nivel: 'importante' },
  { forma: 'chip', nivel: 'importante' },
  { forma: 'chip', nivel: 'secundaria' },
  { forma: 'chip', nivel: 'secundaria' },
  { forma: 'chip', nivel: 'opcional' },
  { forma: 'chip', nivel: 'opcional' },
]

interface SeccionCoberturaProps {
  fraccionamientoId?: string
  desde?: string
  papeles: readonly Papel[]
  activa: boolean
  alCambiarFiltros: (filtros: { fraccionamientoId?: string; desde?: string }) => void
}

function agruparDiasPorCaseta(
  dias: readonly CoberturaDia[],
  nombresCasetasConocidas: ReadonlyMap<string, string>,
  etiquetaCaseta: (numero: number) => string,
) {
  const mapaCasetas = construirMapaCasetasVisibles(
    dias.map((dia) => dia.casetaId),
    nombresCasetasConocidas,
    etiquetaCaseta,
  )
  const grupos = new Map<string, Map<string, CoberturaDia>>()
  for (const dia of dias) {
    let porFecha = grupos.get(dia.casetaId)
    if (!porFecha) {
      porFecha = new Map<string, CoberturaDia>()
      grupos.set(dia.casetaId, porFecha)
    }
    porFecha.set(dia.fecha, dia)
  }
  return [...grupos.entries()].map(([casetaId, diasPorFecha]) => ({
    casetaId,
    nombre: mapaCasetas.get(casetaId) ?? etiquetaCaseta(1),
    diasPorFecha,
  }))
}

/** Cobertura semanal por caseta y día de un fraccionamiento. */
export function SeccionCobertura({
  fraccionamientoId,
  desde,
  papeles,
  activa,
  alCambiarFiltros,
}: SeccionCoberturaProps) {
  const { t } = useTranslation('guardias')
  const ids = {
    fraccionamiento: useId(),
    desde: useId(),
  }

  const fraccionamientoActivo = fraccionamientoId ?? ''
  const desdeActivo = desde && esFechaValida(desde) ? desde : fechaHoyEnZona(ZONA_HORARIA_CENTRO_MX)
  const hastaActivo = sumarDiasFecha(desdeActivo, DIAS_POR_SEMANA - 1)
  const fechasSemana = useMemo(
    () => Array.from({ length: DIAS_POR_SEMANA }, (_, indice) => sumarDiasFecha(desdeActivo, indice)),
    [desdeActivo],
  )

  const puedeConsultar = activa && Boolean(fraccionamientoActivo)
  const puedeLeerCasetas = papeles.includes('direccion') || papeles.includes('tecnico')

  const opcionesFraccionamientos = useOpcionesFraccionamientos({ enabled: activa })
  const consulta = useCoberturaFraccionamiento(
    {
      fraccionamientoId: fraccionamientoActivo,
      desde: desdeActivo,
      hasta: hastaActivo,
    },
    { enabled: puedeConsultar },
  )
  const casetasInstalacion = useCasetasInstalacion(fraccionamientoActivo, {
    enabled: puedeConsultar && puedeLeerCasetas,
  })

  const casetasAgrupadas = useMemo(() => {
    const nombresConocidos = new Map<string, string>()
    for (const caseta of casetasInstalacion.data?.casetas ?? []) {
      nombresConocidos.set(caseta.id, caseta.nombre)
    }
    return agruparDiasPorCaseta(consulta.data?.dias ?? [], nombresConocidos, (numero) =>
      t('cobertura.casetaGenerica', { numero }),
    )
  }, [consulta.data?.dias, casetasInstalacion.data?.casetas, t])

  return (
    <Lienzo>
      <Card className="p-4">
        <div className="flex flex-col gap-4">
          <ErrorCargaFraccionamientos
            consulta={opcionesFraccionamientos}
            alReintentar={() => void opcionesFraccionamientos.refetch()}
          />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_12rem_auto] lg:items-end">
            <Campo id={ids.fraccionamiento} etiqueta={t('cobertura.fraccionamiento')}>
              <Select
                disabled={opcionesFraccionamientos.isPending || opcionesFraccionamientos.isError}
                value={valorParaSelect(fraccionamientoActivo)}
                onValueChange={(valor) =>
                  alCambiarFiltros({
                    fraccionamientoId: valorDesdeSelect(valor) || undefined,
                    desde,
                  })
                }
              >
                <SelectTrigger id={ids.fraccionamiento}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={VALOR_SELECT_VACIO}>{t('cobertura.elegirFraccionamiento')}</SelectItem>
                  {(opcionesFraccionamientos.data ?? []).map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Campo>

            <Campo id={ids.desde} etiqueta={t('cobertura.desde')}>
              <CampoFechaSemana
                key={desdeActivo}
                id={ids.desde}
                valor={desdeActivo}
                alCambiar={(valor) =>
                  alCambiarFiltros({
                    fraccionamientoId: fraccionamientoActivo || undefined,
                    desde: valor,
                  })
                }
              />
            </Campo>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  alCambiarFiltros({
                    fraccionamientoId: fraccionamientoActivo || undefined,
                    desde: sumarDiasFecha(desdeActivo, -DIAS_POR_SEMANA),
                  })
                }
              >
                <ChevronLeft aria-hidden />
                {t('cobertura.semanaAnterior')}
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() =>
                  alCambiarFiltros({
                    fraccionamientoId: fraccionamientoActivo || undefined,
                    desde: sumarDiasFecha(desdeActivo, DIAS_POR_SEMANA),
                  })
                }
              >
                {t('cobertura.semanaSiguiente')}
                <ChevronRight aria-hidden />
              </Button>
            </div>
          </div>
        </div>
      </Card>

      <LienzoSeccion
        descripcion={t('cobertura.rangoSemana', {
          desde: formatDayMonth(desdeActivo),
          hasta: formatDayMonth(hastaActivo),
        })}
      >
        <TablaCobertura
          fraccionamientoActivo={fraccionamientoActivo}
          consulta={consulta}
          casetasAgrupadas={casetasAgrupadas}
          fechasSemana={fechasSemana}
        />
      </LienzoSeccion>
    </Lienzo>
  )
}

function TablaCobertura({
  fraccionamientoActivo,
  consulta,
  casetasAgrupadas,
  fechasSemana,
}: {
  fraccionamientoActivo: string
  consulta: ReturnType<typeof useCoberturaFraccionamiento>
  casetasAgrupadas: ReturnType<typeof agruparDiasPorCaseta>
  fechasSemana: readonly string[]
}): ReactNode {
  const { t } = useTranslation('guardias')
  const zonaHoraria = consulta.data?.zonaHoraria ?? ZONA_HORARIA_CENTRO_MX
  const mostrarAvisoZona = Boolean(consulta.data?.zonaHoraria) && zonaHoraria !== ZONA_HORARIA_CENTRO_MX

  if (!fraccionamientoActivo) {
    return (
      <EstadoVacio
        titulo={t('cobertura.sinFraccionamientoTitulo')}
        descripcion={t('cobertura.sinFraccionamientoDescripcion')}
      />
    )
  }
  if (consulta.isPending) {
    return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} />
  }
  if (consulta.isError) {
    if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
    return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
  }
  if (casetasAgrupadas.length === 0) {
    return <EstadoVacio titulo={t('cobertura.vaciaTitulo')} descripcion={t('cobertura.vaciaDescripcion')} />
  }

  return (
    <div className="flex flex-col gap-4">
      {mostrarAvisoZona ? (
        <Alert tone="info">{t('cobertura.avisoZonaHoraria', { zona: zonaHoraria })}</Alert>
      ) : null}
      <TableCard className="relative">
        {consulta.isFetching ? <BarraProgreso /> : null}
        <Table className="text-tabla">
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-36">{t('cobertura.casetaColumna')}</TableHead>
              {fechasSemana.map((fecha) => (
                <TableHead key={fecha} className="min-w-28 whitespace-nowrap">
                  {formatearDiaSemanaCorto(fecha)}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {casetasAgrupadas.map((caseta) => (
              <TableRow key={caseta.casetaId}>
                <TableCell className="min-w-36 font-medium">{caseta.nombre}</TableCell>
                {fechasSemana.map((fecha) => {
                  const dia = caseta.diasPorFecha.get(fecha)
                  return (
                    <TableCell key={fecha} className="min-w-28 align-top whitespace-nowrap">
                      <CeldaCoberturaDia dia={dia} zonaHoraria={zonaHoraria} />
                    </TableCell>
                  )
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </TableCard>
    </div>
  )
}

function CampoFechaSemana({
  id,
  valor,
  alCambiar,
}: {
  id: string
  valor: string
  alCambiar: (fecha: string) => void
}) {
  const [texto, setTexto] = useState(valor)
  return (
    <Input
      id={id}
      type="date"
      value={texto}
      onChange={(evento) => {
        const nuevo = evento.target.value
        setTexto(nuevo)
        if (esFechaValida(nuevo)) alCambiar(nuevo)
      }}
    />
  )
}

function ErrorCargaFraccionamientos({
  consulta,
  alReintentar,
}: {
  consulta: { isError: boolean; error: unknown }
  alReintentar: () => void
}) {
  if (!consulta.isError) return null
  if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
  return <EstadoError error={consulta.error} alReintentar={alReintentar} />
}

function CeldaCoberturaDia({ dia, zonaHoraria }: { dia: CoberturaDia | undefined; zonaHoraria: string }) {
  const { t } = useTranslation('guardias')
  if (!dia) {
    return <span className="text-texto-tenue">{t('cobertura.sinDato')}</span>
  }
  if (dia.huecos.length === 0) {
    return <ChipEstado tono="exito">{t('cobertura.cubierto')}</ChipEstado>
  }
  return (
    <ul className="flex flex-col gap-0.5 text-xs font-medium text-alert-texto">
      {dia.huecos.map((hueco, indice) => {
        const inicio = formatearHoraEnZona(hueco.desde, zonaHoraria)
        const fin = formatearHoraFinHueco(hueco.hasta, dia.fecha, zonaHoraria)
        return <li key={`${hueco.desde}-${indice}`} className="cifras">{`${inicio} – ${fin}`}</li>
      })}
    </ul>
  )
}
