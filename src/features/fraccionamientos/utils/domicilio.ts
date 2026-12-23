import type { DomicilioFraccionamiento } from '@/entities/fraccionamiento-empresa/types'

/** Catálogo INEGI para mostrar el nombre de la entidad en lugar de la clave numérica. */
const ENTIDADES_POR_CLAVE: Readonly<Record<string, string>> = {
  '01': 'Aguascalientes',
  '02': 'Baja California',
  '03': 'Baja California Sur',
  '04': 'Campeche',
  '05': 'Coahuila de Zaragoza',
  '06': 'Colima',
  '07': 'Chiapas',
  '08': 'Chihuahua',
  '09': 'Ciudad de México',
  '10': 'Durango',
  '11': 'Guanajuato',
  '12': 'Guerrero',
  '13': 'Hidalgo',
  '14': 'Jalisco',
  '15': 'México',
  '16': 'Michoacán de Ocampo',
  '17': 'Morelos',
  '18': 'Nayarit',
  '19': 'Nuevo León',
  '20': 'Oaxaca',
  '21': 'Puebla',
  '22': 'Querétaro',
  '23': 'Quintana Roo',
  '24': 'San Luis Potosí',
  '25': 'Sinaloa',
  '26': 'Sonora',
  '27': 'Tabasco',
  '28': 'Tamaulipas',
  '29': 'Tlaxcala',
  '30': 'Veracruz de Ignacio de la Llave',
  '31': 'Yucatán',
  '32': 'Zacatecas',
}

/** Formatea el domicilio del fraccionamiento en una línea legible. */
export function formatearDomicilio(domicilio: DomicilioFraccionamiento): string {
  const numero = domicilio.numeroInterior
    ? `${domicilio.numeroExterior} Int. ${domicilio.numeroInterior}`
    : domicilio.numeroExterior
  const entidad = ENTIDADES_POR_CLAVE[domicilio.entidadFederativaClave] ?? domicilio.entidadFederativaClave
  return `${domicilio.calle} ${numero}, Col. ${domicilio.colonia}, C.P. ${domicilio.codigoPostal}, ${domicilio.municipio}, ${entidad}`
}
