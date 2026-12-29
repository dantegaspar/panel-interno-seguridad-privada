import { getRouteApi, useNavigate } from '@tanstack/react-router'
import { useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from 'react'

import { useListaAccionesPersonal } from '@/entities/accion-personal/hooks/use-accion-personal'
import {
  ACCIONES_PERSONAL,
  contarDiasRango,
  esFechaValida,
  esTipoAccionPersonal,
  MAX_DIAS_RANGO_BITACORA,
  MAX_RESULTADOS_BITACORA,
  type AccionPersonal,
} from '@/entities/accion-personal/types'
import { useOpcionesFraccionamientos } from '@/entities/fraccionamiento-empresa/hooks/use-fraccionamientos-empresa'
import { useOpcionesPersonal } from '@/entities/personal/hooks/use-personal'
import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { puedeVerSeccion } from '@/entities/sesion/secciones'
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
import { ChipEstado } from '@/components/patterns/chip-estado'
import { EncabezadoPagina } from '@/components/patterns/encabezado-pagina'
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

const ruta = getRouteApi('/_privado/bitacora')

const COLUMNAS_ESQUELETO: ColumnaEsqueleto[] = [
  { forma: 'texto', nivel: 'principal' },
  { forma: 'identidad', nivel: 'importante' },
  { forma: 'texto', nivel: 'importante' },
  { forma: 'texto', nivel: 'secundaria' },
  { forma: 'texto', nivel: 'secundaria' },
]

const FECHA_HORA_CDMX = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'America/Mexico_City',
})

function formatearOcurridaEn(isoDateTime: string): string {
  const fecha = new Date(isoDateTime)
  if (Number.isNaN(fecha.getTime())) return isoDateTime
  return FECHA_HORA_CDMX.format(fecha)
}

interface SearchBitacora {
  pagina?: number
  desde?: string
  hasta?: string
  fraccionamientoId?: string
  personalId?: string
  accion?: string
}

function construirSearch(valores: SearchBitacora): SearchBitacora {
  const limpio: SearchBitacora = {}
  if (valores.pagina && valores.pagina > 1) limpio.pagina = valores.pagina
  if (valores.desde) limpio.desde = valores.desde
  if (valores.hasta) limpio.hasta = valores.hasta
  if (valores.fraccionamientoId) limpio.fraccionamientoId = valores.fraccionamientoId
  if (valores.personalId) limpio.personalId = valores.personalId
  if (valores.accion) limpio.accion = valores.accion
  return limpio
}

function calcularTotalPaginasBitacora(total: number, porPagina: number): number {
  const porTotal = calcularTotalPaginas(total, porPagina)
  const porTope = Math.max(1, Math.floor(MAX_RESULTADOS_BITACORA / porPagina))
  return Math.min(porTotal, porTope)
}

function validarFechasFiltro(
  desde: string,
  hasta: string,
  mensajes: { fecha: string; orden: string; rango: string },
): string {
  if ((desde && !esFechaValida(desde)) || (hasta && !esFechaValida(hasta))) return mensajes.fecha
  if (desde && hasta && hasta < desde) return mensajes.orden
  if (desde && hasta && contarDiasRango(desde, hasta) > MAX_DIAS_RANGO_BITACORA) return mensajes.rango
  return ''
}

function claveFiltros(search: SearchBitacora): string {
  return [
    search.desde ?? '',
    search.hasta ?? '',
    search.fraccionamientoId ?? '',
    search.personalId ?? '',
    search.accion ?? '',
  ].join('|')
}

/** Bitácora completa de las acciones del personal (solo Dirección). */
export function PaginaBitacora() {
  const { t } = useTranslation(['bitacora', 'navegacion'])
  const search = ruta.useSearch()
  const { data: sesion } = useSesion()
  const papeles = sesion?.papeles ?? []
  const puedeVer = puedeVerSeccion(papeles, 'bitacora')

  if (!puedeVer) {
    return (
      <div className="flex flex-col gap-8">
        <EncabezadoPagina titulo={t('navegacion:secciones.bitacora')} />
        <EstadoSinPermiso />
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-8">
      <EncabezadoPagina titulo={t('navegacion:secciones.bitacora')} />
      <ContenidoBitacora search={search} />
    </div>
  )
}

function useCatalogosBitacora() {
  const { t } = useTranslation('bitacora')
  const opcionesFraccionamientos = useOpcionesFraccionamientos()
  const opcionesPersonal = useOpcionesPersonal()

  const nombresFraccionamientos = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const item of opcionesFraccionamientos.data ?? []) mapa.set(item.id, item.nombre)
    return mapa
  }, [opcionesFraccionamientos.data])

  const nombresPersonas = useMemo(() => {
    const mapa = new Map<string, string>()
    for (const persona of opcionesPersonal.data ?? []) {
      mapa.set(persona.id, persona.nombre ?? persona.correo ?? t('personaDesconocida'))
    }
    return mapa
  }, [opcionesPersonal.data, t])

  return {
    fraccionamientos: opcionesFraccionamientos.data ?? [],
    personas: opcionesPersonal.data ?? [],
    nombresFraccionamientos,
    nombresPersonas,
  }
}

function filtrosDesdeSearch(search: SearchBitacora) {
  return {
    pagina: search.pagina ?? 1,
    desde: search.desde || undefined,
    hasta: search.hasta || undefined,
    fraccionamientoId: search.fraccionamientoId || undefined,
    personalId: search.personalId || undefined,
    accion: esTipoAccionPersonal(search.accion) ? search.accion : undefined,
  }
}

function ContenidoBitacora({ search }: { search: SearchBitacora }) {
  const { t } = useTranslation('bitacora')
  const navigate = useNavigate()
  const filtros = filtrosDesdeSearch(search)
  const consulta = useListaAccionesPersonal(filtros)
  const catalogos = useCatalogosBitacora()

  const totalPaginas =
    consulta.data && !consulta.isError && consulta.data.total > 0
      ? calcularTotalPaginasBitacora(consulta.data.total, consulta.data.porPagina)
      : null
  const paginaFueraDeRango =
    totalPaginas !== null && !consulta.isPlaceholderData && filtros.pagina > totalPaginas

  useEffect(() => {
    if (!paginaFueraDeRango || totalPaginas === null) return
    void navigate({
      to: '/bitacora',
      search: construirSearch({ ...search, pagina: totalPaginas }),
      replace: true,
    })
  }, [paginaFueraDeRango, totalPaginas, navigate, search])

  const sinFechas = !search.desde && !search.hasta
  const descripcion = obtenerDescripcion({ datos: consulta.data, sinFechas, t })

  return (
    <Lienzo>
      <FormularioFiltros
        key={claveFiltros(search)}
        valoresIniciales={search}
        fraccionamientos={catalogos.fraccionamientos}
        personas={catalogos.personas}
        alAplicar={(nuevos) =>
          void navigate({ to: '/bitacora', search: construirSearch({ ...nuevos, pagina: 1 }) })
        }
        alLimpiar={() => void navigate({ to: '/bitacora', search: {} })}
      />
      <LienzoSeccion descripcion={descripcion}>
        {sinFechas && consulta.data ? (
          <p className="text-xs text-texto-suave">{t('sinFechasAviso')}</p>
        ) : null}
        <TablaBitacora
          consulta={consulta}
          paginaFueraDeRango={paginaFueraDeRango}
          nombresFraccionamientos={catalogos.nombresFraccionamientos}
          nombresPersonas={catalogos.nombresPersonas}
          alCambiarPagina={(nuevaPagina) =>
            void navigate({ to: '/bitacora', search: construirSearch({ ...search, pagina: nuevaPagina }) })
          }
        />
      </LienzoSeccion>
    </Lienzo>
  )
}

function obtenerDescripcion({
  datos,
  sinFechas,
  t,
}: {
  datos: { total: number; desde: string; hasta: string } | undefined
  sinFechas: boolean
  t: ReturnType<typeof useTranslation<'bitacora'>>['t']
}): string | undefined {
  if (datos) {
    return `${t('resumen', { count: datos.total })} · ${t('rangoMostrado', {
      desde: formatDate(datos.desde),
      hasta: formatDate(datos.hasta),
    })}`
  }
  return sinFechas ? t('sinFechasAviso') : undefined
}

function TablaBitacora({
  consulta,
  paginaFueraDeRango,
  nombresFraccionamientos,
  nombresPersonas,
  alCambiarPagina,
}: {
  consulta: ReturnType<typeof useListaAccionesPersonal>
  paginaFueraDeRango: boolean
  nombresFraccionamientos: Map<string, string>
  nombresPersonas: Map<string, string>
  alCambiarPagina: (pagina: number) => void
}) {
  const { t } = useTranslation(['bitacora', 'shell'])

  if (consulta.isPending) return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
  if (consulta.isError) {
    if (isPermissionDenied(consulta.error)) return <EstadoSinPermiso />
    return <EstadoError error={consulta.error} alReintentar={() => void consulta.refetch()} />
  }
  if (consulta.data.total === 0) {
    return <EstadoVacio titulo={t('vaciaTitulo')} descripcion={t('vaciaDescripcion')} />
  }
  if (paginaFueraDeRango || consulta.data.acciones.length === 0) {
    return <EstadoCargandoTabla columnas={COLUMNAS_ESQUELETO} paginacion />
  }

  const { acciones, porPagina, total } = consulta.data
  const totalAcotado = Math.min(total, MAX_RESULTADOS_BITACORA)

  return (
    <div className="@container flex flex-col gap-4">
      {total > MAX_RESULTADOS_BITACORA ? <Alert tone="info">{t('topeResultados')}</Alert> : null}
      <TableCard className="relative">
        {consulta.isFetching ? <BarraProgreso /> : null}
        <Table className="text-tabla">
          <TableHeader>
            <TableRow>
              <TableHead className="min-w-36">{t('columnas.cuando')}</TableHead>
              <TableHead>{t('columnas.persona')}</TableHead>
              <TableHead>{t('columnas.accion')}</TableHead>
              <TableHead className="hidden @[52rem]:table-cell">{t('columnas.fraccionamiento')}</TableHead>
              <TableHead className="hidden @[64rem]:table-cell">{t('columnas.detalle')}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {acciones.map((accion) => (
              <FilaAccion
                key={accion.id}
                accion={accion}
                nombresFraccionamientos={nombresFraccionamientos}
                nombresPersonas={nombresPersonas}
              />
            ))}
          </TableBody>
        </Table>
      </TableCard>
      <Paginacion
        datos={{ pagina: consulta.data.pagina, porPagina, total: totalAcotado }}
        alCambiarPagina={alCambiarPagina}
      />
    </div>
  )
}

function FilaAccion({
  accion,
  nombresFraccionamientos,
  nombresPersonas,
}: {
  accion: AccionPersonal
  nombresFraccionamientos: Map<string, string>
  nombresPersonas: Map<string, string>
}) {
  const { t } = useTranslation(['bitacora', 'shell'])
  const fraccionamiento = accion.fraccionamientoId
    ? (nombresFraccionamientos.get(accion.fraccionamientoId) ?? t('fraccionamientoDesconocido'))
    : t('sinAplica')

  return (
    <TableRow>
      <TableCell className="min-w-36 whitespace-nowrap">{formatearOcurridaEn(accion.ocurridaEn)}</TableCell>
      <TableCell>
        <CeldaPersona accion={accion} nombresPersonas={nombresPersonas} />
      </TableCell>
      <TableCell>
        <ChipEstado tono="neutro">{t(`acciones.${accion.accion}`)}</ChipEstado>
      </TableCell>
      <TableCell className="hidden @[52rem]:table-cell">{fraccionamiento}</TableCell>
      <TableCell className="hidden max-w-sm text-pretty @[64rem]:table-cell">
        <CeldaDetalle accion={accion} />
      </TableCell>
    </TableRow>
  )
}

function CeldaPersona({
  accion,
  nombresPersonas,
}: {
  accion: AccionPersonal
  nombresPersonas: Map<string, string>
}) {
  const { t } = useTranslation(['bitacora', 'shell'])
  if (accion.personalId === null) {
    return <span className="text-texto-suave">{t('consola')}</span>
  }
  const nombre = nombresPersonas.get(accion.personalId) ?? t('personaDesconocida')
  return (
    <CeldaDoble
      principal={nombre}
      secundario={accion.papel ? t(`shell:usuario.papeles.${accion.papel}`) : undefined}
    />
  )
}

function CeldaDetalle({ accion }: { accion: AccionPersonal }) {
  const { t } = useTranslation(['bitacora', 'shell'])
  const partes: ReactNode[] = []
  if (accion.cambioDePapeles) {
    const antes = accion.cambioDePapeles.antes.map((p) => t(`shell:usuario.papeles.${p}`)).join(', ')
    const despues = accion.cambioDePapeles.despues.map((p) => t(`shell:usuario.papeles.${p}`)).join(', ')
    partes.push(
      <span key="papeles" className="block text-xs text-texto-suave">
        {t('cambioPapeles', { antes, despues })}
      </span>,
    )
  }
  if (accion.motivo) {
    partes.push(
      <span key="motivo" className="block">
        <span className="font-medium">{t(`motivos.${accion.motivo.clave}`)}</span>
        {accion.motivo.texto ? ` · ${accion.motivo.texto}` : ''}
      </span>,
    )
  }
  return partes.length > 0 ? <div className="flex flex-col gap-0.5">{partes}</div> : t('sinAplica')
}

function FormularioFiltros({
  valoresIniciales,
  fraccionamientos,
  personas,
  alAplicar,
  alLimpiar,
}: {
  valoresIniciales: SearchBitacora
  fraccionamientos: { id: string; nombre: string }[]
  personas: { id: string; nombre: string | null; correo: string | null }[]
  alAplicar: (filtros: Omit<SearchBitacora, 'pagina'>) => void
  alLimpiar: () => void
}) {
  const { t } = useTranslation('bitacora')
  const ids = {
    desde: useId(),
    hasta: useId(),
    fraccionamiento: useId(),
    persona: useId(),
    accion: useId(),
  }
  const [desde, setDesde] = useState(valoresIniciales.desde ?? '')
  const [hasta, setHasta] = useState(valoresIniciales.hasta ?? '')
  const [fraccionamientoId, setFraccionamientoId] = useState(valoresIniciales.fraccionamientoId ?? '')
  const [personalId, setPersonalId] = useState(valoresIniciales.personalId ?? '')
  const [accion, setAccion] = useState(valoresIniciales.accion ?? '')
  const [errorFechas, setErrorFechas] = useState('')

  function manejarEnvio(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault()
    const error = validarFechasFiltro(desde, hasta, {
      fecha: t('filtros.errorFecha'),
      orden: t('filtros.errorOrden'),
      rango: t('filtros.errorRango'),
    })
    setErrorFechas(error)
    if (error) return

    alAplicar({
      desde: desde || undefined,
      hasta: hasta || undefined,
      fraccionamientoId: fraccionamientoId || undefined,
      personalId: personalId || undefined,
      accion: accion || undefined,
    })
  }

  function manejarLimpiar() {
    setDesde('')
    setHasta('')
    setFraccionamientoId('')
    setPersonalId('')
    setAccion('')
    setErrorFechas('')
    alLimpiar()
  }

  return (
    <Card className="p-4">
      <form className="flex flex-col gap-4" onSubmit={manejarEnvio} noValidate>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <Campo id={ids.desde} etiqueta={t('filtros.desde')}>
            <Input
              id={ids.desde}
              type="date"
              value={desde}
              onChange={(evento) => setDesde(evento.target.value)}
            />
          </Campo>
          <Campo id={ids.hasta} etiqueta={t('filtros.hasta')}>
            <Input
              id={ids.hasta}
              type="date"
              value={hasta}
              onChange={(evento) => setHasta(evento.target.value)}
            />
          </Campo>
          <Campo id={ids.fraccionamiento} etiqueta={t('filtros.fraccionamiento')}>
            <Select
              value={valorParaSelect(fraccionamientoId)}
              onValueChange={(valor) => setFraccionamientoId(valorDesdeSelect(valor))}
            >
              <SelectTrigger id={ids.fraccionamiento}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>{t('filtros.todosFraccionamientos')}</SelectItem>
                {fraccionamientos.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.nombre}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
          <Campo id={ids.persona} etiqueta={t('filtros.persona')}>
            <Select
              value={valorParaSelect(personalId)}
              onValueChange={(valor) => setPersonalId(valorDesdeSelect(valor))}
            >
              <SelectTrigger id={ids.persona}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>{t('filtros.todasPersonas')}</SelectItem>
                {personas.map((persona) => (
                  <SelectItem key={persona.id} value={persona.id}>
                    {persona.nombre ?? persona.correo ?? t('personaDesconocida')}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
          <Campo id={ids.accion} etiqueta={t('filtros.accion')}>
            <Select
              value={valorParaSelect(accion)}
              onValueChange={(valor) => setAccion(valorDesdeSelect(valor))}
            >
              <SelectTrigger id={ids.accion}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={VALOR_SELECT_VACIO}>{t('filtros.todasAcciones')}</SelectItem>
                {ACCIONES_PERSONAL.map((clave) => (
                  <SelectItem key={clave} value={clave}>
                    {t(`acciones.${clave}`)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Campo>
        </div>

        {errorFechas ? <Alert tone="danger">{errorFechas}</Alert> : null}

        <div className="flex flex-wrap gap-2">
          <Button type="submit">{t('filtros.aplicar')}</Button>
          <Button type="button" variant="secondary" onClick={manejarLimpiar}>
            {t('filtros.limpiar')}
          </Button>
        </div>
      </form>
    </Card>
  )
}
