/** Llaves de caché de TanStack Query para la sesión del panel. */
export const sesionKeys = {
  all: ['sesion'] as const,
  /** Llave de la mutación que cierra la sesión: mientras corre, un 401 no es una sesión perdida. */
  cerrar: ['sesion', 'cerrar'] as const,
}
