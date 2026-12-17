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
