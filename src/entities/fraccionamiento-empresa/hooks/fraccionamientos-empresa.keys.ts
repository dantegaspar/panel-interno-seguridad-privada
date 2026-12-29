/** Llaves de caché de TanStack Query para los fraccionamientos del sistema interno. */
export const fraccionamientosEmpresaKeys = {
  all: ['fraccionamientos-empresa'] as const,
  listas: () => [...fraccionamientosEmpresaKeys.all, 'lista'] as const,
  lista: (pagina: number, porPagina: number) =>
    [...fraccionamientosEmpresaKeys.listas(), { pagina, porPagina }] as const,
  opciones: () => [...fraccionamientosEmpresaKeys.listas(), 'opciones'] as const,
  fichas: () => [...fraccionamientosEmpresaKeys.all, 'ficha'] as const,
  ficha: (fraccionamientoId: string) => [...fraccionamientosEmpresaKeys.fichas(), fraccionamientoId] as const,
  equipos: (fraccionamientoId: string) =>
    [...fraccionamientosEmpresaKeys.all, 'equipos', fraccionamientoId] as const,
  equiposLista: (fraccionamientoId: string, pagina: number, porPagina: number) =>
    [...fraccionamientosEmpresaKeys.equipos(fraccionamientoId), { pagina, porPagina }] as const,
  equiposTodos: (fraccionamientoId: string) =>
    [...fraccionamientosEmpresaKeys.equipos(fraccionamientoId), 'todos'] as const,
  porRecuperar: (clienteId: string) =>
    [...fraccionamientosEmpresaKeys.all, 'por-recuperar', clienteId] as const,
}
