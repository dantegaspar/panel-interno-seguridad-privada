/** Llaves de caché de TanStack Query para el catálogo de planes y paquetes. */
export const catalogoKeys = {
  all: ['catalogo'] as const,
  planes: () => [...catalogoKeys.all, 'planes'] as const,
  paquetes: () => [...catalogoKeys.all, 'paquetes'] as const,
}
