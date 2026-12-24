import type { LinkProps } from '@tanstack/react-router'

import { PAPELES_POR_SECCION, puedeVerSeccion, type ClaveSeccion } from '@/entities/sesion/secciones'
import type { Papel } from '@/entities/sesion/types'
import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { CORTE } from '@/mocks/pantallas/tablero'
import { formatCurrency, formatDate } from '@/utils/format'

/** A dónde lleva cada sección. */
export const RUTA_POR_SECCION: Record<ClaveSeccion, LinkProps['to']> = {
  inicio: '/',
  clientes: '/clientes',
  fraccionamientos: '/fraccionamientos',
  inventario: '/inventario',
  ordenes: '/ordenes',
  guardias: '/guardias',
  jornada: '/jornada',
  soporte: '/soporte',
  personal: '/personal',
  bitacora: '/bitacora',
  cobranza: '/cobranza',
}

export function usePapeles(): readonly Papel[] {
  const { data: sesion } = useSesion()
  return sesion?.papeles ?? []
}

/** Cada bloque del tablero aparece solo si la persona ve la sección donde se resuelve. */
export function usePuedeVer() {
  const papeles = usePapeles()
  return (seccion: ClaveSeccion) => puedeVerSeccion(papeles, seccion)
}

/** Quién atiende algo: los papeles de su sección, sin Dirección (que ve todo, pero no es quien lo resuelve). */
export function papelesResponsables(seccion: ClaveSeccion): readonly Papel[] {
  return (PAPELES_POR_SECCION[seccion] ?? []).filter((papel) => papel !== 'direccion')
}

/** Las variables que usan los textos de la cola y de los próximos días (`inicio.ts`). */
type VariableTexto =
  'horario' | 'minutos' | 'fecha' | 'monto' | 'cargos' | 'guardia' | 'motivo' | 'equipo' | 'count'

/**
 * Los datos de un texto ya listos para mostrarse: montos en pesos y fechas en palabras. Cada tipo trae solo las
 * variables de su texto; el tipo de retorno las declara todas para que `t()` acepte cualquier clave del grupo.
 */
export function datosLegibles(datos: Readonly<Record<string, string | number>>) {
  const legibles: Record<string, string | number> = {}
  for (const [clave, valor] of Object.entries(datos)) {
    if (clave === 'monto' && typeof valor === 'number') legibles[clave] = formatCurrency(valor)
    else if (clave === 'fecha' && typeof valor === 'string') legibles[clave] = formatDate(valor)
    else legibles[clave] = valor
  }
  return legibles as Record<VariableTexto, string | number>
}

/** Lo de hoy se dice con la hora; lo anterior, con la fecha. Las horas de los datos ya vienen en hora local. */
export function cuando(iso: string): { hora: string } | { fecha: string } {
  const fecha = iso.slice(0, 10)
  if (fecha === CORTE.slice(0, 10)) return { hora: iso.slice(11, 16) }
  return { fecha: formatDate(fecha) }
}

export const HORA_CORTE = CORTE.slice(11, 16)
