/** Llaves de caché de TanStack Query para clientes y sus contratos. */
export const clienteKeys = {
  all: ['clientes'] as const,
  listas: () => [...clienteKeys.all, 'lista'] as const,
  lista: (pagina: number, porPagina: number) => [...clienteKeys.listas(), { pagina, porPagina }] as const,
  opciones: () => [...clienteKeys.listas(), 'opciones'] as const,
  fichas: () => [...clienteKeys.all, 'ficha'] as const,
  ficha: (clienteId: string) => [...clienteKeys.fichas(), clienteId] as const,
  contratosTodos: () => [...clienteKeys.all, 'contratos'] as const,
  contratos: (clienteId: string) => [...clienteKeys.contratosTodos(), clienteId] as const,
}
