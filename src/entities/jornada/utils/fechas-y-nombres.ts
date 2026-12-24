import { ZONA_HORARIA_CENTRO_MX } from '../types'

const REGEXP_FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/

function partesEnZona(instante: Date, zonaHoraria: string) {
  const formato = new Intl.DateTimeFormat('en-CA', {
    timeZone: zonaHoraria,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  const partes = new Map<string, string>()
  for (const parte of formato.formatToParts(instante)) {
    partes.set(parte.type, parte.value)
  }
  return {
    anio: partes.get('year') ?? '1970',
    mes: partes.get('month') ?? '01',
    dia: partes.get('day') ?? '01',
    hora: partes.get('hour') ?? '00',
    minuto: partes.get('minute') ?? '00',
  }
}

function obtenerZonaSegura(zonaHoraria: string): string {
  try {
    new Intl.DateTimeFormat('es-MX', { timeZone: zonaHoraria })
    return zonaHoraria
  } catch {
    return ZONA_HORARIA_CENTRO_MX
  }
}

/** Valida que `fecha` tenga forma `AAAA-MM-DD` y exista en el calendario. */
export function esFechaValida(fecha: string): boolean {
  if (!REGEXP_FECHA_ISO.test(fecha)) return false
  const [y = 0, m = 1, d = 1] = fecha.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

/** Cuenta los días inclusivos entre dos fechas `AAAA-MM-DD` sin depender del horario de verano. */
export function contarDiasRango(desde: string, hasta: string): number {
  const [y1 = 0, m1 = 1, d1 = 1] = desde.split('-').map(Number)
  const [y2 = 0, m2 = 1, d2 = 1] = hasta.split('-').map(Number)
  const ms1 = Date.UTC(y1, m1 - 1, d1)
  const ms2 = Date.UTC(y2, m2 - 1, d2)
  return Math.round((ms2 - ms1) / 86_400_000) + 1
}

/** Suma o resta días a una fecha `AAAA-MM-DD`. */
export function sumarDiasFecha(isoDate: string, dias: number): string {
  const [y = 0, m = 1, d = 1] = isoDate.split('-').map(Number)
  const fecha = new Date(Date.UTC(y, m - 1, d + dias))
  const anio = String(fecha.getUTCFullYear()).padStart(4, '0')
  const mes = String(fecha.getUTCMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getUTCDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

/** Fecha actual `AAAA-MM-DD` en la zona horaria indicada (por omisión, Ciudad de México). */
export function fechaHoyEnZona(zonaHoraria = ZONA_HORARIA_CENTRO_MX, ahora = new Date()): string {
  const { anio, mes, dia } = partesEnZona(ahora, obtenerZonaSegura(zonaHoraria))
  return `${anio}-${mes}-${dia}`
}

/** Año actual en la Ciudad de México. */
export function anioActualEnCdmx(ahora = new Date()): number {
  const { anio } = partesEnZona(ahora, ZONA_HORARIA_CENTRO_MX)
  return Number(anio)
}

/** Fecha calendario `AAAA-MM-DD` de un instante ISO en una zona horaria. */
export function fechaIsoEnZona(isoDateTime: string, zonaHoraria: string): string | null {
  const instante = new Date(isoDateTime)
  if (Number.isNaN(instante.getTime())) return null
  const { anio, mes, dia } = partesEnZona(instante, obtenerZonaSegura(zonaHoraria))
  return `${anio}-${mes}-${dia}`
}

/** Hora `HH:MM` de un instante ISO en una zona horaria (24 horas, `00:00`–`23:59`). */
export function formatearHoraEnZona(isoDateTime: string, zonaHoraria: string): string {
  const instante = new Date(isoDateTime)
  if (Number.isNaN(instante.getTime())) return isoDateTime
  const { hora, minuto } = partesEnZona(instante, obtenerZonaSegura(zonaHoraria))
  return `${hora}:${minuto}`
}

/** Fecha corta y hora (`23 dic, 07:00`) de un instante ISO en la zona horaria indicada. */
export function formatearFechaHoraEnZona(isoDateTime: string, zonaHoraria: string): string {
  const instante = new Date(isoDateTime)
  if (Number.isNaN(instante.getTime())) return isoDateTime
  return new Intl.DateTimeFormat('es-MX', {
    timeZone: obtenerZonaSegura(zonaHoraria),
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instante)
}

/** Rango horario de un turno programado en la zona horaria del fraccionamiento. */
export function formatearRangoTurnoEnZona(inicioIso: string, finIso: string, zonaHoraria: string): string {
  const fechaInicio = fechaIsoEnZona(inicioIso, zonaHoraria)
  const fechaFin = fechaIsoEnZona(finIso, zonaHoraria)
  if (!fechaInicio || !fechaFin) return `${inicioIso} – ${finIso}`
  if (fechaInicio === fechaFin) {
    return `${formatearFechaHoraEnZona(inicioIso, zonaHoraria)} – ${formatearHoraEnZona(finIso, zonaHoraria)}`
  }
  return `${formatearFechaHoraEnZona(inicioIso, zonaHoraria)} – ${formatearFechaHoraEnZona(finIso, zonaHoraria)}`
}

/** Hora final de un hueco de cobertura: si llega a la medianoche del día siguiente, muestra `24:00`. */
export function formatearHoraFinHueco(hastaIso: string, fechaDia: string, zonaHoraria: string): string {
  const instante = new Date(hastaIso)
  if (Number.isNaN(instante.getTime())) return hastaIso
  const zona = obtenerZonaSegura(zonaHoraria)
  const { anio, mes, dia, hora, minuto } = partesEnZona(instante, zona)
  const fechaHasta = `${anio}-${mes}-${dia}`
  if (fechaHasta > fechaDia && hora === '00' && minuto === '00') {
    return '24:00'
  }
  return `${hora}:${minuto}`
}

/** Día corto con fecha (`jue 17 dic`) para encabezados de cobertura. */
export function formatearDiaSemanaCorto(isoDate: string): string {
  const [y = 0, m = 1, d = 1] = isoDate.slice(0, 10).split('-').map(Number)
  return new Intl.DateTimeFormat('es-MX', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(y, m - 1, d))
}

/** Minutos expresados como horas y minutos (`0 min`, `45 min`, `8 h`, `1 h 30 min`). */
export function formatearMinutos(totalMinutos: number): string {
  const horas = Math.floor(totalMinutos / 60)
  const minutos = totalMinutos % 60
  if (horas === 0) return `${minutos} min`
  if (minutos === 0) return `${horas} h`
  return `${horas} h ${minutos} min`
}

/**
 * Construye un mapa estable de `casetaId -> nombre visible` para los elementos visibles: usa el nombre real
 * cuando está disponible y numera «Caseta 1», «Caseta 2», ... para los demás en orden de aparición.
 */
export function construirMapaCasetasVisibles(
  casetaIdsVisibles: readonly string[],
  nombresConocidos: ReadonlyMap<string, string>,
  etiquetaCaseta: (numero: number) => string,
): Map<string, string> {
  const mapa = new Map<string, string>()
  let contador = 0
  for (const casetaId of casetaIdsVisibles) {
    if (mapa.has(casetaId)) continue
    const conocido = nombresConocidos.get(casetaId)
    if (conocido) {
      mapa.set(casetaId, conocido)
    } else {
      contador += 1
      mapa.set(casetaId, etiquetaCaseta(contador))
    }
  }
  return mapa
}
