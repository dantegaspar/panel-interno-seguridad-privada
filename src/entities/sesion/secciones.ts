import type { navegacion } from '@/lib/i18n/es-MX/navegacion'

import type { Papel } from './types'

/** Claves de `navegacion:secciones`: cada pantalla del sistema interno. */
export type ClaveSeccion = keyof typeof navegacion.secciones

/**
 * Quién ve cada sección; la que no aparece la ve todo el personal. Solo oculta: el API revisa el permiso en cada
 * petición. Vive aquí, y no en el menú, para que el inicio y la barra superior filtren con la misma regla.
 */
export const PAPELES_POR_SECCION: Partial<Record<ClaveSeccion, readonly Papel[]>> = {
  clientes: ['direccion', 'operacion', 'cobranza'],
  fraccionamientos: ['direccion', 'operacion', 'soporte', 'tecnico', 'coordinacion_guardias'],
  inventario: ['direccion', 'operacion', 'tecnico', 'soporte'],
  ordenes: ['direccion', 'tecnico'],
  guardias: ['direccion', 'coordinacion_guardias'],
  jornada: ['direccion', 'coordinacion_guardias'],
  soporte: ['direccion', 'soporte'],
  personal: ['direccion'],
  bitacora: ['direccion'],
  cobranza: ['direccion', 'cobranza', 'operacion'],
}

/** ¿Alguien con estos papeles ve la sección? */
export function puedeVerSeccion(papeles: readonly Papel[], seccion: ClaveSeccion): boolean {
  const permitidos = PAPELES_POR_SECCION[seccion]
  return !permitidos || permitidos.some((papel) => papeles.includes(papel))
}
