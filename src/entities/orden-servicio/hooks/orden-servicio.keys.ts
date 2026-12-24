import type { FiltrosListaOrdenesServicio } from '../types'

/** Llaves de caché de TanStack Query para órdenes de servicio y levantamientos. */
export const ordenServicioKeys = {
  all: ['orden-servicio'] as const,
  listas: () => [...ordenServicioKeys.all, 'lista'] as const,
  lista: (filtros: FiltrosListaOrdenesServicio) => [...ordenServicioKeys.listas(), filtros] as const,
  levantamientos: (fraccionamientoId: string) =>
    [...ordenServicioKeys.all, 'levantamientos', fraccionamientoId] as const,
  levantamientosLista: (fraccionamientoId: string, pagina: number, porPagina: number) =>
    [...ordenServicioKeys.levantamientos(fraccionamientoId), { pagina, porPagina }] as const,
}
