/** Llaves de caché de TanStack Query para el personal del sistema interno. */
export const personalKeys = {
  all: ['personal'] as const,
  listas: () => [...personalKeys.all, 'lista'] as const,
  lista: (pagina: number, porPagina: number) => [...personalKeys.listas(), { pagina, porPagina }] as const,
  opciones: () => [...personalKeys.listas(), 'opciones'] as const,
}
