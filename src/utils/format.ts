/**
 * Formato de datos personales y cifras. Los teléfonos e identificaciones se muestran
 * enmascarados por defecto (Principio VI de la constitución).
 */
export function maskPhone(phone: string) {
  const digits = phone.replace(/\D/g, '')
  if (digits.length < 4) return '••••'
  return `••• ••• ${digits.slice(-4)}`
}

export function maskId(identification: string) {
  if (identification.length <= 4) return '••••'
  return `${'•'.repeat(identification.length - 4)}${identification.slice(-4)}`
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat('es-MX').format(value)
}

export function getInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

const MONEDA = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })

export function formatCurrency(value: number) {
  return MONEDA.format(value)
}

const FECHA_CORTA = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
const FECHA_HORA = new Intl.DateTimeFormat('es-MX', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})
const DIA_MES = new Intl.DateTimeFormat('es-MX', { day: 'numeric', month: 'short' })

/** `2026-12-17` → «17 dic 2026». Lee la fecha como local, sin corrimiento por zona horaria. */
export function formatDate(isoDate: string) {
  const [year = 0, month = 1, day = 1] = isoDate.slice(0, 10).split('-').map(Number)
  return FECHA_CORTA.format(new Date(year, month - 1, day))
}

/** Instante ISO con zona (`2026-12-17T20:30:00Z`) en fecha y hora local del navegador. */
export function formatDateTime(isoDateTime: string) {
  const fecha = new Date(isoDateTime)
  if (Number.isNaN(fecha.getTime())) return isoDateTime
  return FECHA_HORA.format(fecha)
}

/** `2026-12-18` → «18 dic». Para fechas de los próximos días, donde el año no aporta. */
export function formatDayMonth(isoDate: string) {
  const [year = 0, month = 1, day = 1] = isoDate.slice(0, 10).split('-').map(Number)
  return DIA_MES.format(new Date(year, month - 1, day))
}
