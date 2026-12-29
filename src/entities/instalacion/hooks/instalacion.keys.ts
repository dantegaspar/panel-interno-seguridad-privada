/** Llaves de caché de TanStack Query para instalación de casetas, Centinelas y órdenes de servicio. */
export const instalacionKeys = {
  all: ['instalacion'] as const,
  casetas: (fraccionamientoId: string) => [...instalacionKeys.all, 'casetas', fraccionamientoId] as const,
  centinelas: (fraccionamientoId: string) =>
    [...instalacionKeys.all, 'centinelas', fraccionamientoId] as const,
  centinelasLista: (fraccionamientoId: string, pagina: number, porPagina: number) =>
    [...instalacionKeys.centinelas(fraccionamientoId), { pagina, porPagina }] as const,
  centinelasTodos: (fraccionamientoId: string) =>
    [...instalacionKeys.centinelas(fraccionamientoId), 'todos'] as const,
  ordenesRetiro: (fraccionamientoId: string) =>
    [...instalacionKeys.all, 'ordenes-retiro', fraccionamientoId] as const,
}
