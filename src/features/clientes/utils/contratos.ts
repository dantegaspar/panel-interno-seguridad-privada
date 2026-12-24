import type { Contrato } from '@/entities/cliente/types'

export const ENTIDADES_FEDERATIVAS: readonly { clave: string; nombre: string }[] = [
  { clave: '01', nombre: 'Aguascalientes' },
  { clave: '02', nombre: 'Baja California' },
  { clave: '03', nombre: 'Baja California Sur' },
  { clave: '04', nombre: 'Campeche' },
  { clave: '05', nombre: 'Coahuila de Zaragoza' },
  { clave: '06', nombre: 'Colima' },
  { clave: '07', nombre: 'Chiapas' },
  { clave: '08', nombre: 'Chihuahua' },
  { clave: '09', nombre: 'Ciudad de México' },
  { clave: '10', nombre: 'Durango' },
  { clave: '11', nombre: 'Guanajuato' },
  { clave: '12', nombre: 'Guerrero' },
  { clave: '13', nombre: 'Hidalgo' },
  { clave: '14', nombre: 'Jalisco' },
  { clave: '15', nombre: 'México' },
  { clave: '16', nombre: 'Michoacán de Ocampo' },
  { clave: '17', nombre: 'Morelos' },
  { clave: '18', nombre: 'Nayarit' },
  { clave: '19', nombre: 'Nuevo León' },
  { clave: '20', nombre: 'Oaxaca' },
  { clave: '21', nombre: 'Puebla' },
  { clave: '22', nombre: 'Querétaro' },
  { clave: '23', nombre: 'Quintana Roo' },
  { clave: '24', nombre: 'San Luis Potosí' },
  { clave: '25', nombre: 'Sinaloa' },
  { clave: '26', nombre: 'Sonora' },
  { clave: '27', nombre: 'Tabasco' },
  { clave: '28', nombre: 'Tamaulipas' },
  { clave: '29', nombre: 'Tlaxcala' },
  { clave: '30', nombre: 'Veracruz de Ignacio de la Llave' },
  { clave: '31', nombre: 'Yucatán' },
  { clave: '32', nombre: 'Zacatecas' },
]

export const ZONAS_HORARIAS_MX: readonly string[] = [
  'America/Mexico_City',
  'America/Monterrey',
  'America/Cancun',
  'America/Merida',
  'America/Chihuahua',
  'America/Ciudad_Juarez',
  'America/Hermosillo',
  'America/Mazatlan',
  'America/Tijuana',
  'America/Bahia_Banderas',
  'America/Matamoros',
  'America/Ojinaga',
]

/** Fecha local del navegador en formato `AAAA-MM-DD`, sin corrimiento por UTC. */
export function fechaHoyLocal(fecha = new Date()): string {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

export type EstadoContrato = 'anulado' | 'por_iniciar' | 'terminado' | 'vigente'

/** Calcula el estado visible de un contrato a partir de la fecha local actual. */
export function estadoDelContrato(contrato: Contrato, hoy = fechaHoyLocal()): EstadoContrato {
  if (contrato.estaAnulado) return 'anulado'
  if (contrato.vigenteDesde > hoy) return 'por_iniciar'
  if (contrato.vigenteHasta !== null && contrato.vigenteHasta < hoy) return 'terminado'
  return 'vigente'
}

export function contratoEstaVigente(contrato: Contrato, hoy = fechaHoyLocal()): boolean {
  return estadoDelContrato(contrato, hoy) === 'vigente'
}
