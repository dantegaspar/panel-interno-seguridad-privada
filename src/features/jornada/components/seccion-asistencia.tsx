import { useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from 'react'

import { useOpcionesFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useFichaFraccionamiento } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useCasetasInstalacion } from '@/entities/instalacion/hooks/use-instalacion'
import { useListaAsistencia } from '@/entities/jornada/hooks/use-jornada'
import {
  MAX_DIAS_RANGO_ASISTENCIA,
  ZONA_HORARIA_CENTRO_MX,
  type EstadoAsistencia,
  type FilaAsistencia,
} from '@/entities/jornada/types'
import {
  construirMapaCasetasVisibles,
  contarDiasRango,
  esFechaValida,
  fechaHoyEnZona,
  formatearFechaHoraEnZona,
  formatearMinutos,
  formatearRangoTurnoEnZona,
  sumarDiasFecha,
} from '@/entities/jornada/utils/fechas-y-nombres'
import type { Papel } from '@/entities/sesion/types'
import { isPermissionDenied } from '@/lib/api/client'
import { useTranslation } from '@/lib/i18n'
import { formatDate } from '@/utils/format'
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
import { ChipEstado, type TonoEstado } from '@/components/patterns/chip-estado'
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
import { CeldaDoble } from '@/components/patterns/listado-maqueta'
import { calcularTotalPaginas, Paginacion } from '@/components/patterns/paginacion'

import { useTodosGuardiasFraccionamiento } from '../hooks/use-todos-guardias-fraccionamiento'

const TONO_ESTADO: Record<EstadoAsistencia, TonoEstado> = {
  asistio: 'exito',
  falta: 'peligro',
  justificada: 'info',
  por_terminar: 'neutro',
  sin_programar: 'aviso',
}

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'identidad', nivel: 'principal' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'texto', nivel: 'opcional' },
  { forma: 'cifra', nivel: 'opcional' },
  { forma: 'cifra', nivel: 'opcional' },
  { forma: 'cifra', nivel: 'opcional' },
  { forma: 'chip', nivel: 'importante' },
]

export interface FiltrosUrlAsistencia {
  fraccionamientoId?: string
  desde?: string
  hasta?: string
  pagina?: number
}

interface SeccionAsistenciaProps {
  filtrosUrl: FiltrosUrlAsistencia
  papeles: readonly Papel[]
  alAplicarFiltros: (filtros: { fraccionamientoId: string; desde: string; hasta: string }) => void
  alLimpiarFiltros: () => void
  alCambiarPagina: (pagina: number) => void
  alCorregirPagina: (pagina: number) => void
}

function validarRangoFechas(
  desde: string,
  hasta: string,
  mensajes: { fecha: string; orden: string; rango: string },
): string {
  if (!esFechaValida(desde) || !esFechaValida(hasta)) return mensajes.fecha
  if (hasta < desde) return mensajes.orden
  if (contarDiasRango(desde, hasta) > MAX_DIAS_RANGO_ASISTENCIA) return mensajes.rango
  return ''
}

function claveFormularioFiltros(filtros: FiltrosUrlAsistencia): string {
  return `${filtros.fraccionamientoId ?? ''}|${filtros.desde ?? ''}|${filtros.hasta ?? ''}`
}

function useCatalogosAsistencia(
  fraccionamientoId: string,
  filas: readonly FilaAsistencia[],
  papeles: readonly Papel[],
  habilitado: boolean,
) {
  const { t } = useTranslation('jornada')
  const puedeLeerCasetas = papeles.includes('direccion') || papeles.includes('tecnico')
  const opcionesFraccionamientos = useOpcionesFraccionamientos()
  const fichaFraccionamiento = useFichaFraccionamiento(habilitado ? fraccionamientoId : null)
  const guardiasFraccionamiento = useTodosGuardiasFraccionamiento(habilitado ? fraccionamientoId : null)
  const casetasInstalacion = useCasetasInstalacion(fraccionamientoId, {
    enabled: habilitado && puedeLeerCasetas,
  })

  const zonaHoraria = fichaFraccionamiento.data?.fraccionamiento.zonaHoraria ?? ZONA_HORARIA_CENTRO_MX
  const mostrarAvisoZona =
    Boolean(fichaFraccionamiento.data?.fraccionamiento.zonaHoraria) && zonaHoraria !== ZONA_HORARIA_CENTRO_MX

  const nombresGuardias = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const guardia of guardiasFraccionamiento.data ?? []) mapa.set(guardia.id, guardia.nombre)
    return mapa
  }, [guardiasFraccionamiento.data])

  const nombresCasetasConocidas = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const caseta of casetasInstalacion.data?.casetas ?? []) mapa.set(caseta.id, caseta.nombre)
    return mapa
  }, [casetasInstalacion.data?.casetas])

  const mapaCasetas = useMemo(() => {
    const idsVisibles = filas.map((fila) => fila.casetaId)
    return construirMapaCasetasVisibles(idsVisibles, nombresCasetasConocidas, (numero) =>
      t('asistencia.casetaGenerica', { numero }),
    )
  }, [filas, nombresCasetasConocidas, t])

  return {
    fraccionamientos: opcionesFraccionamientos.data ?? [],
    opcionesFraccionamientos,
    zonaHoraria,
    mostrarAvisoZona,
    nombresGuardias,
    mapaCasetas,
  }
}

function resolverFiltrosActivos(filtrosUrl: FiltrosUrlAsistencia) {
  const hastaPorOmision = fechaHoyEnZona(ZONA_HORARIA_CENTRO_MX)
  return {
    fraccionamientoActivo: filtrosUrl.fraccionamientoId ?? '',
    desdeActivo: filtrosUrl.desde ?? sumarDiasFecha(hastaPorOmision, -6),
    hastaActivo: filtrosUrl.hasta ?? hastaPorOmision,
    paginaActiva: filtrosUrl.pagina ?? 1,
  }
}

function calcularPaginacionAsistencia(
  consulta: ReturnType<typeof useListaAsistencia>,
  paginaActiva: number,
  puedeConsultar: boolean,
) {
  const totalPaginas =
    consulta.data && !consulta.isError && consulta.data.total > 0
      ? calcularTotalPaginas(consulta.data.total, consulta.data.porPagina)
      : null
  const paginaFueraDeRango =
    puedeConsultar && totalPaginas !== null && !consulta.isPlaceholderData && paginaActiva > totalPaginas
  return { totalPaginas, paginaFueraDeRango }
}

/** Consulta real de asistencia por fraccionamiento y rango de fechas (por omisión, últimos 7 días). */
export function SeccionAsistencia({
  filtrosUrl,
  papeles,
  alAplicarFiltros,
  alLimpiarFiltros,
  alCambiarPagina,
  alCorregirPagina,
}: SeccionAsistenciaProps) {
  const { t } = useTranslation('jornada')
  const { fraccionamientoActivo, desdeActivo, hastaActivo, paginaActiva } = resolverFiltrosActivos(filtrosUrl)

  const errorFechasUrl = fraccionamientoActivo
    ? validarRangoFechas(desdeActivo, hastaActivo, {
        fecha: t('asistencia.filtros.errorFecha'),
        orden: t('asistencia.filtros.errorOrden'),
        rango: t('asistencia.filtros.errorRango'),
      })
    : ''

  const puedeConsultar = Boolean(fraccionamientoActivo) && errorFechasUrl === ''
  const consulta = useListaAsistencia(
    {
      fraccionamientoId: fraccionamientoActivo,
      desde: desdeActivo,
      hasta: hastaActivo,
      pagina: paginaActiva,
    },
    { enabled: puedeConsultar },
  )
  const catalogos = useCatalogosAsistencia(
    fraccionamientoActivo,
    consulta.data?.filas ?? [],
    papeles,
    puedeConsultar,
  )
  const { totalPaginas, paginaFueraDeRango } = calcularPaginacionAsistencia(
    consulta,
    paginaActiva,
    puedeConsultar,
  )

  useEffect(() => {
    if (!paginaFueraDeRango || totalPaginas === null) return
    alCorregirPagina(totalPaginas)
  }, [paginaFueraDeRango, totalPaginas, alCorregirPagina])

  const descripcion =
    puedeConsultar && consulta.data
      ? `${t('asistencia.resumen', { count: consulta.data.total })} · ${t('asistencia.rangoMostrado', {
          desde: formatDate(desdeActivo),
          hasta: formatDate(hastaActivo),
        })}`
      : undefined

  return (
    <Lienzo>
      <FormularioFiltrosAsistencia
        key={claveFormularioFiltros(filtrosUrl)}
        fraccionamientoInicial={fraccionamientoActivo}
        desdeInicial={desdeActivo}
        hastaInicial={hastaActivo}
        fraccionamientos={catalogos.fraccionamientos}
        consultaFraccionamientos={catalogos.opcionesFraccionamientos}
        alAplicar={alAplicarFiltros}
        alLimpiar={alLimpiarFiltros}
      />
      <LienzoSeccion descripcion={descripcion}>
        <TablaAsistencia
          fraccionamientoActivo={fraccionamientoActivo}
          errorFechasUrl={errorFechasUrl}
          consulta={consulta}
          paginaFueraDeRango={paginaFueraDeRango}
          zonaHoraria={catalogos.zonaHoraria}
          mostrarAvisoZona={catalogos.mostrarAvisoZona}
          nombresGuardias={catalogos.nombresGuardias}
          mapaCasetas={catalogos.mapaCasetas}
          alCambiarPagina={alCambiarPagina}
        />
      </LienzoSeccion>
    </Lienzo>
  )
}

function TablaAsistencia({
  fraccionamientoActivo,
  errorFechasUrl,
  consulta,
  paginaFueraDeRango,
  zonaHoraria,
  mostrarAvisoZona,
  nombresGuardias,
  mapaCasetas,
  alCambiarPagina,
}: {
  fraccionamientoActivo: string
  errorFechasUrl: string
  consulta: ReturnType<typeof useListaAsistencia>
  paginaFueraDeRango: boolean
  zonaHoraria: string
  mostrarAvisoZona: boolean
  nombresGuardias: ReadonlyMap<string, string>
  mapaCasetas: ReadonlyMap<string, string>
  alCambiarPagina: (pagina: number) => void
}): ReactNode {
  const { t } = useTranslation('jornada')

  if (!fraccionamientoActivo) {
    return (
      <EstadoVacio
        titulo={t('asistencia.sinFraccionamientoTitulo')}
        descripcion={t('asistencia.sinFraccionamientoDescripcion')}
      />
    )
  }
  if (errorFechasUrl) {
    return <Alert tone="danger">{errorFechasUrl}</Alert>
  }
  if (consulta.isPending) {
    return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
  }
  if (consulta.isError) {
    if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
    return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
  }
  if (consulta.data.total === 0) {
    return <EstadoVacio titulo={t('asistencia.vaciaTitulo')} descripcion={t('asistencia.vaciaDescripcion')} />
  }
  if (paginaFueraDeRango || consulta.data.filas.length === 0) {
    return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
  }

  const { filas, porPagina, total } = consulta.data
  return (
    <div className="@container flex flex-col gap-4">
      {mostrarAvisoZona ? (
        <Alert tone="info">{t('asistencia.avisoZonaHoraria', { zona: zonaHoraria })}</Alert>
      ) : null}
      <TableCard className="relative">
        {consulta.isFetching ? <BarraProgreso /> : null}
        <Table className="text-tabla">
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-44">{t('asistencia.columnas.guardia')}</TableHead>
              <TableHead className="hidden @[52rem]:table-cell">
                {t('asistencia.columnas.programado')}
              </TableHead>
              <TableHead className="hidden @[52rem]:table-cell">{t('asistencia.columnas.llegada')}</TableHead>
              <TableHead className="hidden @[64rem]:table-cell">{t('asistencia.columnas.salida')}</TableHead>
              <TableHead className="hidden text-right @[64rem]:table-cell">
                {t('asistencia.columnas.retardo')}
              </TableHead>
              <TableHead className="hidden text-right @[72rem]:table-cell">
                {t('asistencia.columnas.trabajado')}
              </TableHead>
              <TableHead className="hidden text-right @[72rem]:table-cell">
                {t('asistencia.columnas.cubierto')}
              </TableHead>
              <TableHead>{t('asistencia.columnas.estado')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filas.map((fila, indice) => (
              <FilaTablaAsistencia
                key={fila.turnoProgramado?.id ?? fila.turnosReales[0]?.id ?? `${fila.casetaId}-${indice}`}
                fila={fila}
                zonaHoraria={zonaHoraria}
                nombresGuardias={nombresGuardias}
                nombreCaseta={mapaCasetas.get(fila.casetaId) ?? t('asistencia.casetaGenerica', { numero: 1 })}
              />
            ))}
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

function resolverGuardiaFila(
  fila: FilaAsistencia,
  nombresGuardias: ReadonlyMap<string, string>,
  sinGuardia: string,
  guardiaDesconocido: string,
): string {
  if (fila.turnosReales.length === 0) return sinGuardia
  const nombres: string[] = []
  const vistos = new Set<string>()
  for (const turno of fila.turnosReales) {
    if (vistos.has(turno.guardiaId)) continue
    vistos.add(turno.guardiaId)
    nombres.push(nombresGuardias.get(turno.guardiaId) ?? guardiaDesconocido)
  }
  return nombres.join(', ')
}

function FilaTablaAsistencia({
  fila,
  zonaHoraria,
  nombresGuardias,
  nombreCaseta,
}: {
  fila: FilaAsistencia
  zonaHoraria: string
  nombresGuardias: ReadonlyMap<string, string>
  nombreCaseta: string
}) {
  const { t } = useTranslation('jornada')
  const guardiaVisible = resolverGuardiaFila(
    fila,
    nombresGuardias,
    t('asistencia.sinGuardia'),
    t('asistencia.guardiaDesconocido'),
  )
  const primerTurnoReal = fila.turnosReales[0]
  const ultimoTurnoReal = fila.turnosReales[fila.turnosReales.length - 1]
  const turnoConAvisoTablet = fila.turnosReales.find((turno) => turno.esHoraInformadaPorLaTablet)

  const programadoTexto = fila.turnoProgramado
    ? formatearRangoTurnoEnZona(fila.turnoProgramado.inicio, fila.turnoProgramado.fin, zonaHoraria)
    : t('asistencia.sinProgramar')

  const llegadaTexto = primerTurnoReal
    ? formatearFechaHoraEnZona(primerTurnoReal.iniciadoEn, zonaHoraria)
    : t('asistencia.sinMarca')

  let salidaTexto: string = t('asistencia.sinMarca')
  if (ultimoTurnoReal) {
    salidaTexto = ultimoTurnoReal.terminadoEn
      ? formatearFechaHoraEnZona(ultimoTurnoReal.terminadoEn, zonaHoraria)
      : t('asistencia.enCurso')
  }

  const retardoTexto =
    fila.retardoMinutos !== null ? formatearMinutos(fila.retardoMinutos) : t('asistencia.sinMarca')
  const trabajadoTexto = formatearMinutos(fila.minutosTrabajados)
  const cubiertoTexto = formatearMinutos(fila.minutosCubiertos)

  return (
    <TableRow>
      <TableCell className="min-w-44">
        <div className="flex flex-col gap-1">
          <CeldaDoble principal={guardiaVisible} secundario={nombreCaseta} />
          <span className="text-xs text-texto-suave @[52rem]:hidden">
            {t('asistencia.resumenCortoMovil', { trabajado: trabajadoTexto, retardo: retardoTexto })}
          </span>
          {fila.debeRevisarse ? (
            <ChipEstado tono="aviso" className="w-fit whitespace-normal">
              {t('asistencia.avisoRevisar')}
            </ChipEstado>
          ) : null}
          {fila.esHoraInformadaPorLaTablet ? (
            <ChipEstado tono="aviso" className="w-fit whitespace-normal">
              {t('asistencia.avisoHoraTablet')}
            </ChipEstado>
          ) : null}
        </div>
      </TableCell>
      <TableCell className="hidden @[52rem]:table-cell">{programadoTexto}</TableCell>
      <TableCell className="hidden whitespace-nowrap @[52rem]:table-cell">
        <div className="flex flex-col">
          <span>{llegadaTexto}</span>
          {turnoConAvisoTablet ? (
            <span className="text-xs text-texto-tenue">
              {t('asistencia.recibidoEn', {
                fechaHora: formatearFechaHoraEnZona(turnoConAvisoTablet.recibidoEn, zonaHoraria),
              })}
            </span>
          ) : null}
        </div>
      </TableCell>
      <TableCell className="hidden whitespace-nowrap @[64rem]:table-cell">{salidaTexto}</TableCell>
      <TableCell className="cifras hidden text-right whitespace-nowrap @[64rem]:table-cell">
        {retardoTexto}
      </TableCell>
      <TableCell className="cifras hidden text-right whitespace-nowrap @[72rem]:table-cell">
        {trabajadoTexto}
      </TableCell>
      <TableCell className="cifras hidden text-right whitespace-nowrap @[72rem]:table-cell">
        {cubiertoTexto}
      </TableCell>
      <TableCell>
        <ChipEstado tono={TONO_ESTADO[fila.estado]}>{t(`asistencia.estado.${fila.estado}`)}</ChipEstado>
      </TableCell>
    </TableRow>
  )
}

function FormularioFiltrosAsistencia({
  fraccionamientoInicial,
  desdeInicial,
  hastaInicial,
  fraccionamientos,
  consultaFraccionamientos,
  alAplicar,
  alLimpiar,
}: {
  fraccionamientoInicial: string
  desdeInicial: string
  hastaInicial: string
  fraccionamientos: { id: string; nombre: string }[]
  consultaFraccionamientos: {
    isPending: boolean
    isError: boolean
    error: unknown
    refetch: () => unknown
  }
  alAplicar: (filtros: { fraccionamientoId: string; desde: string; hasta: string }) => void
  alLimpiar: () => void
}) {
  const { t } = useTranslation('jornada')
  const ids = {
    fraccionamiento: useId(),
    desde: useId(),
    hasta: useId(),
  }
  const [fraccionamientoId, setFraccionamientoId] = useState(fraccionamientoInicial)
  const [desde, setDesde] = useState(desdeInicial)
  const [hasta, setHasta] = useState(hastaInicial)
  const [errorFiltro, setErrorFiltro] = useState('')

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    if (!fraccionamientoId) {
      setErrorFiltro(t('asistencia.filtros.errorFraccionamiento'))
      return
    }
    const errorFechas = validarRangoFechas(desde, hasta, {
      fecha: t('asistencia.filtros.errorFecha'),
      orden: t('asistencia.filtros.errorOrden'),
      rango: t('asistencia.filtros.errorRango'),
    })
    setErrorFiltro(errorFechas)
    if (errorFechas) return

    alAplicar({ fraccionamientoId, desde, hasta })
  }

  function manejarLimpiar() {
    const porOmision = resolverFiltrosActivos({})
    setFraccionamientoId('')
    setDesde(porOmision.desdeActivo)
    setHasta(porOmision.hastaActivo)
    setErrorFiltro('')
    alLimpiar()
  }

  return (
    <Card className="p-4">
      <form className="flex flex-col gap-4" onSubmit={manejarEnvio} noValidate>
        <ErrorCargaFraccionamientos
          consulta={consultaFraccionamientos}
          alReintentar={() => void consultaFraccionamientos.refetch()}
        />

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Campo id={ids.fraccionamiento} etiqueta={t('asistencia.filtros.fraccionamiento')} requerido>
            <Select
              disabled={consultaFraccionamientos.isPending || consultaFraccionamientos.isError}
              value={valorParaSelect(fraccionamientoId)}
              onValueChange={(valor) => {
                setFraccionamientoId(valorDesdeSelect(valor))
                setErrorFiltro('')
              }}
            >
              <SelectTrigger id={ids.fraccionamiento}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>
                  {t('asistencia.filtros.elegirFraccionamiento')}
                </SelectItem>
                {fraccionamientos.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
          <Campo id={ids.desde} etiqueta={t('asistencia.filtros.desde')} requerido>
            <Input
              id={ids.desde}
              type="date"
              value={desde}
              onChange={(evento) => {
                setDesde(evento.target.value)
                setErrorFiltro('')
              }}
            />
          </Campo>
          <Campo id={ids.hasta} etiqueta={t('asistencia.filtros.hasta')} requerido>
            <Input
              id={ids.hasta}
              type="date"
              value={hasta}
              onChange={(evento) => {
                setHasta(evento.target.value)
                setErrorFiltro('')
              }}
            />
          </Campo>
        </div>

        {errorFiltro ? <Alert tone="danger">{errorFiltro}</Alert> : null}

        <div className="flex flex-wrap gap-2">
          <Button type="submit">{t('asistencia.filtros.aplicar')}</Button>
          <Button type="button" variant="secondary" onClick={manejarLimpiar}>
            {t('asistencia.filtros.limpiar')}
          </Button>
        </div>
      </form>
    </Card>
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
