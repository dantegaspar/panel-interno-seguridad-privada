import type { FiltrosListaEquipos } from '../types'

/** Llaves de caché de TanStack Query para el inventario de equipo, lotes, atención y reportes. */
export const equipoKeys = {
  all: ['equipo'] as const,
  listas: () => [...equipoKeys.all, 'lista'] as const,
  lista: (filtros: FiltrosListaEquipos) => [...equipoKeys.listas(), filtros] as const,
  ficha: (equipoId: string) => [...equipoKeys.all, 'ficha', equipoId] as const,
  movimientos: (equipoId: string) => [...equipoKeys.all, 'movimientos', equipoId] as const,
  movimientosPagina: (equipoId: string, pagina: number, porPagina: number) =>
    [...equipoKeys.movimientos(equipoId), { pagina, porPagina }] as const,
  lotes: () => [...equipoKeys.all, 'lotes'] as const,
  lotesPagina: (pagina: number, porPagina: number) => [...equipoKeys.lotes(), { pagina, porPagina }] as const,
  entregas: (loteTagsId: string) => [...equipoKeys.all, 'entregas', loteTagsId] as const,
  entregasPagina: (loteTagsId: string, pagina: number, porPagina: number) =>
    [...equipoKeys.entregas(loteTagsId), { pagina, porPagina }] as const,
  atencion: () => [...equipoKeys.all, 'atencion'] as const,
  atencionPagina: (pagina: number, porPagina: number) =>
    [...equipoKeys.atencion(), { pagina, porPagina }] as const,
  atencionTodo: () => [...equipoKeys.atencion(), 'todo'] as const,
  reportes: () => [...equipoKeys.all, 'reportes'] as const,
  reportesPagina: (pagina: number, porPagina: number) =>
    [...equipoKeys.reportes(), { pagina, porPagina }] as const,
  reportesTodos: () => [...equipoKeys.reportes(), 'todos'] as const,
  centinelasFraccionamiento: (fraccionamientoId: string) =>
    [...equipoKeys.listas(), 'centinelas-fraccionamiento', fraccionamientoId] as const,
}
