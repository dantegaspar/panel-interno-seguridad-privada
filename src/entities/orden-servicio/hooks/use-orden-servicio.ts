import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  abrirOrdenServicio,
  cancelarOrdenServicio,
  cerrarOrdenServicio,
  listarLevantamientos,
  listarOrdenesServicio,
  POR_PAGINA_LEVANTAMIENTOS,
  POR_PAGINA_ORDENES,
  registrarLevantamiento,
} from '../api/orden-servicio.api'
import type {
  DatosAbrirOrden,
  DatosCancelarOrden,
  DatosCerrarOrden,
  DatosRegistrarLevantamiento,
  FiltrosListaOrdenesServicio,
} from '../types'
import { ordenServicioKeys } from './orden-servicio.keys'

export function useListaOrdenesServicio(filtros: FiltrosListaOrdenesServicio, { enabled = true } = {}) {
  const consultaFiltros = {
    ...filtros,
    porPagina: filtros.porPagina ?? POR_PAGINA_ORDENES,
  }
  return useQuery({
    queryKey: ordenServicioKeys.lista(consultaFiltros),
    queryFn: ({ signal }) => listarOrdenesServicio(consultaFiltros, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useAbrirOrdenServicio() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    mutationFn: (datos: DatosAbrirOrden) => abrirOrdenServicio(datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ordenServicioKeys.listas() })
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useCerrarOrdenServicio() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ ordenServicioId, datos }: { ordenServicioId: string; datos: DatosCerrarOrden }) =>
      cerrarOrdenServicio(ordenServicioId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ordenServicioKeys.listas() })
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useCancelarOrdenServicio() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ ordenServicioId, datos }: { ordenServicioId: string; datos: DatosCancelarOrden }) =>
      cancelarOrdenServicio(ordenServicioId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ordenServicioKeys.listas() })
    },
  })
}

export function useListaLevantamientos(
  fraccionamientoId: string,
  pagina: number,
  { porPagina = POR_PAGINA_LEVANTAMIENTOS, enabled = true } = {},
) {
  return useQuery({
    queryKey: ordenServicioKeys.levantamientosLista(fraccionamientoId, pagina, porPagina),
    queryFn: ({ signal }) => listarLevantamientos(fraccionamientoId, { pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    enabled: Boolean(fraccionamientoId) && enabled,
  })
}

export function useRegistrarLevantamiento(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    mutationFn: (datos: DatosRegistrarLevantamiento) => registrarLevantamiento(fraccionamientoId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ordenServicioKeys.levantamientos(fraccionamientoId),
      })
    },
  })
}
