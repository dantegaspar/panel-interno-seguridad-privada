import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  asignarEquipo,
  darDeAltaEquipo,
  darDeAltaLoteTags,
  darDeBajaEquipo,
  devolverEquipo,
  editarEquipo,
  entregarTags,
  listarEntregasLote,
  listarEquipos,
  listarEstadoEquipo,
  listarLotesTags,
  listarMovimientosEquipo,
  listarReportesEquipo,
  listarTodoElEstadoEquipo,
  listarTodosLosEquiposCentinela,
  listarTodosLosReportesEquipo,
  obtenerEquipo,
  POR_PAGINA_ATENCION,
  POR_PAGINA_INVENTARIO,
  registrarPerdidaEquipo,
  repararEquipo,
} from '../api/equipo.api'
import type {
  CambiosEquipo,
  DatosAltaEquipo,
  DatosAltaLoteTags,
  DatosAsignarEquipo,
  DatosBajaEquipo,
  DatosDevolverEquipo,
  DatosEntregarTags,
  DatosPerdidaEquipo,
  DatosRepararEquipo,
  FiltrosListaEquipos,
} from '../types'
import { equipoKeys } from './equipo.keys'

export function useListaEquipos(filtros: FiltrosListaEquipos, { enabled = true } = {}) {
  const consultaFiltros = {
    ...filtros,
    porPagina: filtros.porPagina ?? POR_PAGINA_INVENTARIO,
  }
  return useQuery({
    queryKey: equipoKeys.lista(consultaFiltros),
    queryFn: ({ signal }) => listarEquipos(consultaFiltros, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useEquipo(equipoId: string | null, { enabled = true } = {}) {
  return useQuery({
    queryKey: equipoKeys.ficha(equipoId ?? ''),
    queryFn: ({ signal }) => obtenerEquipo(equipoId!, signal),
    enabled: Boolean(equipoId) && enabled,
  })
}

export function useMovimientosEquipo(
  equipoId: string | null,
  pagina: number,
  { porPagina = POR_PAGINA_INVENTARIO, enabled = true } = {},
) {
  return useQuery({
    queryKey: equipoKeys.movimientosPagina(equipoId ?? '', pagina, porPagina),
    queryFn: ({ signal }) => listarMovimientosEquipo(equipoId!, { pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    enabled: Boolean(equipoId) && enabled,
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0`. */
export function useDarDeAltaEquipo() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosAltaEquipo) => darDeAltaEquipo(datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: equipoKeys.listas() })
    },
  })
}

/** Mutación con código del autenticador para editar datos de un equipo. */
export function useEditarEquipo(equipoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (cambios: CambiosEquipo) => editarEquipo(equipoId, cambios),
    onSuccess: async (equipoActualizado) => {
      queryClient.setQueryData(equipoKeys.ficha(equipoId), equipoActualizado)
      await queryClient.invalidateQueries({ queryKey: equipoKeys.listas() })
    },
  })
}

function useMutacionMovimiento<Datos>(
  equipoId: string,
  ejecutar: (id: string, datos: Datos) => ReturnType<typeof asignarEquipo>,
) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: Datos) => ejecutar(equipoId, datos),
    onSuccess: async (equipoActualizado) => {
      queryClient.setQueryData(equipoKeys.ficha(equipoId), equipoActualizado)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: equipoKeys.listas() }),
        queryClient.invalidateQueries({ queryKey: equipoKeys.movimientos(equipoId) }),
      ])
    },
  })
}

export function useAsignarEquipo(equipoId: string) {
  return useMutacionMovimiento<DatosAsignarEquipo>(equipoId, asignarEquipo)
}

export function useDevolverEquipo(equipoId: string) {
  return useMutacionMovimiento<DatosDevolverEquipo>(equipoId, devolverEquipo)
}

export function useRepararEquipo(equipoId: string) {
  return useMutacionMovimiento<DatosRepararEquipo>(equipoId, repararEquipo)
}

export function usePerdidaEquipo(equipoId: string) {
  return useMutacionMovimiento<DatosPerdidaEquipo>(equipoId, registrarPerdidaEquipo)
}

export function useBajaEquipo(equipoId: string) {
  return useMutacionMovimiento<DatosBajaEquipo>(equipoId, darDeBajaEquipo)
}

export function useListaLotesTags(
  pagina: number,
  { porPagina = POR_PAGINA_INVENTARIO, enabled = true } = {},
) {
  return useQuery({
    queryKey: equipoKeys.lotesPagina(pagina, porPagina),
    queryFn: ({ signal }) => listarLotesTags({ pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useEntregasLote(
  loteTagsId: string | null,
  pagina: number,
  { porPagina = POR_PAGINA_INVENTARIO, enabled = true } = {},
) {
  return useQuery({
    queryKey: equipoKeys.entregasPagina(loteTagsId ?? '', pagina, porPagina),
    queryFn: ({ signal }) => listarEntregasLote(loteTagsId!, { pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    enabled: Boolean(loteTagsId) && enabled,
  })
}

/** Mutación con código del autenticador para dar de alta un lote de tags. */
export function useDarDeAltaLoteTags() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosAltaLoteTags) => darDeAltaLoteTags(datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: equipoKeys.lotes() })
    },
  })
}

/** Mutación con código del autenticador para entregar tags de un lote a un fraccionamiento. */
export function useEntregarTags(loteTagsId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosEntregarTags) => entregarTags(loteTagsId, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: equipoKeys.lotes() }),
        queryClient.invalidateQueries({ queryKey: equipoKeys.entregas(loteTagsId) }),
      ])
    },
  })
}

/**
 * Estado del equipo por página de fraccionamientos revisados.
 * Tiene límite de 10 consultas por minuto en el API: conserva la página 1 minuto y no vuelve a pedir al
 * recuperar el foco de la ventana.
 */
export function useEstadoEquipo(pagina: number, { porPagina = POR_PAGINA_ATENCION, enabled = true } = {}) {
  return useQuery({
    queryKey: equipoKeys.atencionPagina(pagina, porPagina),
    queryFn: ({ signal }) => listarEstadoEquipo({ pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    enabled,
  })
}

/**
 * El estado del equipo de todos los fraccionamientos, ya recorridas sus páginas: para las cifras de Inicio. Como
 * `useEstadoEquipo`, se conserva 1 minuto y no vuelve a pedir al recuperar el foco (límite de 10 por minuto).
 */
export function useTodoElEstadoEquipo({ enabled = true } = {}) {
  return useQuery({
    queryKey: equipoKeys.atencionTodo(),
    queryFn: ({ signal }) => listarTodoElEstadoEquipo(signal),
    staleTime: 60_000,
    refetchOnWindowFocus: false,
    enabled,
  })
}

export function useReportesEquipo(
  pagina: number,
  { porPagina = POR_PAGINA_INVENTARIO, enabled = true } = {},
) {
  return useQuery({
    queryKey: equipoKeys.reportesPagina(pagina, porPagina),
    queryFn: ({ signal }) => listarReportesEquipo({ pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** Todos los reportes de falla abiertos de la empresa, para filtrar por fraccionamiento en selectores. */
export function useTodosLosReportesEquipo({ enabled = true } = {}) {
  return useQuery({
    queryKey: equipoKeys.reportesTodos(),
    queryFn: ({ signal }) => listarTodosLosReportesEquipo(signal),
    enabled,
  })
}

/** Todos los equipos de tipo Centinela asignados al fraccionamiento, incluidos los vendidos. */
export function useEquiposCentinelaFraccionamiento(fraccionamientoId: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: equipoKeys.centinelasFraccionamiento(fraccionamientoId),
    queryFn: ({ signal }) => listarTodosLosEquiposCentinela(fraccionamientoId, signal),
    enabled: Boolean(fraccionamientoId) && enabled,
  })
}
