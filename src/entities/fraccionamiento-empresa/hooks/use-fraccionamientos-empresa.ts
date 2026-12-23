import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  darDeAltaAdministrador,
  darDeBajaAdministrador,
  listarFraccionamientos,
  obtenerFichaFraccionamiento,
  POR_PAGINA_FRACCIONAMIENTOS,
} from '../api/fraccionamientos-empresa.api'
import type { DatosAltaAdministrador, DatosBajaAdministrador } from '../types'
import { fraccionamientosEmpresaKeys } from './fraccionamientos-empresa.keys'

export function useListaFraccionamientos(
  pagina: number,
  { porPagina = POR_PAGINA_FRACCIONAMIENTOS, enabled = true } = {},
) {
  return useQuery({
    queryKey: fraccionamientosEmpresaKeys.lista(pagina, porPagina),
    queryFn: ({ signal }) => listarFraccionamientos({ pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useFichaFraccionamiento(fraccionamientoId: string | null) {
  return useQuery({
    queryKey: fraccionamientosEmpresaKeys.ficha(fraccionamientoId ?? ''),
    queryFn: ({ signal }) => obtenerFichaFraccionamiento(fraccionamientoId!, signal),
    enabled: Boolean(fraccionamientoId),
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useDarDeAltaAdministrador(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosAltaAdministrador) => darDeAltaAdministrador(fraccionamientoId, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.listas() }),
        queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.ficha(fraccionamientoId) }),
      ])
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useDarDeBajaAdministrador(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ administradorId, datos }: { administradorId: string; datos: DatosBajaAdministrador }) =>
      darDeBajaAdministrador(fraccionamientoId, administradorId, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.listas() }),
        queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.ficha(fraccionamientoId) }),
      ])
    },
  })
}
