/** Llaves de caché de TanStack Query para instalación de casetas y órdenes de servicio. */
export const instalacionKeys = {
  all: ['instalacion'] as const,
  casetas: (fraccionamientoId: string) => [...instalacionKeys.all, 'casetas', fraccionamientoId] as const,
  ordenesRetiro: (fraccionamientoId: string) =>
    [...instalacionKeys.all, 'ordenes-retiro', fraccionamientoId] as const,
}
