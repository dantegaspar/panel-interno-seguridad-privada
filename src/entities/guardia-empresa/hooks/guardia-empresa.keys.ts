/** Llaves de caché de TanStack Query para retiros y guardias de fraccionamientos. */
export const guardiaEmpresaKeys = {
  all: ['guardia-empresa'] as const,
  retiros: () => [...guardiaEmpresaKeys.all, 'retiros'] as const,
  listaRetiros: (pagina: number, porPagina: number) =>
    [...guardiaEmpresaKeys.retiros(), { pagina, porPagina }] as const,
  guardias: (fraccionamientoId: string) =>
    [...guardiaEmpresaKeys.all, 'fraccionamiento', fraccionamientoId] as const,
  listaGuardias: (fraccionamientoId: string, pagina: number, porPagina: number) =>
    [...guardiaEmpresaKeys.guardias(fraccionamientoId), 'lista', { pagina, porPagina }] as const,
  fichaGuardia: (fraccionamientoId: string, guardiaId: string) =>
    [...guardiaEmpresaKeys.guardias(fraccionamientoId), 'ficha', guardiaId] as const,
}
