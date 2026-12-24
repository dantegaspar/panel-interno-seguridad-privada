import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { listarAccionesPersonal, POR_PAGINA_ACCIONES } from '../api/accion-personal.api'
import type { FiltrosAccionesPersonal } from '../types'
import { accionPersonalKeys } from './accion-personal.keys'

export function useListaAccionesPersonal(
  filtros: Omit<FiltrosAccionesPersonal, 'porPagina'> & { porPagina?: number },
  { enabled = true } = {},
) {
  const consultaFiltros: FiltrosAccionesPersonal = {
    ...filtros,
    porPagina: filtros.porPagina ?? POR_PAGINA_ACCIONES,
  }
  return useQuery({
    queryKey: accionPersonalKeys.lista(consultaFiltros),
    queryFn: ({ signal }) => listarAccionesPersonal(consultaFiltros, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}
