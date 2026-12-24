import type { FiltrosAccionesPersonal } from '../types'

/** Llaves de caché de TanStack Query para la bitácora de acciones del personal. */
export const accionPersonalKeys = {
  all: ['accion-personal'] as const,
  listas: () => [...accionPersonalKeys.all, 'lista'] as const,
  lista: (filtros: FiltrosAccionesPersonal) => [...accionPersonalKeys.listas(), filtros] as const,
}
