import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { equipoKeys } from '@/entities/equipo/hooks/equipo.keys'
import { fraccionamientosEmpresaKeys } from '@/entities/fraccionamiento-empresa/hooks/fraccionamientos-empresa.keys'

import {
  confirmarVinculacionControlador,
  darDeAltaCarril,
  darDeAltaCaseta,
  darDeAltaCentinela,
  darDeAltaControlador,
  darDeAltaLector,
  darDeBajaCentinela,
  listarCentinelas,
  listarOrdenesParaRetiro,
  listarTodosLosCentinelas,
  obtenerCasetasInstalacion,
  pedirCodigoVinculacionControlador,
  pedirCodigoVinculacionTablet,
  POR_PAGINA_CENTINELAS,
  retirarCertificadoControlador,
} from '../api/instalacion.api'
import type {
  DatosAltaCarril,
  DatosAltaCaseta,
  DatosAltaCentinela,
  DatosAltaControlador,
  DatosAltaLector,
  DatosBajaCentinela,
  DatosCodigoVinculacionControlador,
  DatosCodigoVinculacionTablet,
  DatosConfirmarVinculacion,
  DatosRetirarCertificado,
} from '../types'
import { instalacionKeys } from './instalacion.keys'

export function useCasetasInstalacion(fraccionamientoId: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: instalacionKeys.casetas(fraccionamientoId),
    queryFn: ({ signal }) => obtenerCasetasInstalacion(fraccionamientoId, signal),
    enabled: Boolean(fraccionamientoId) && enabled,
  })
}

export function useOrdenesParaRetiro(fraccionamientoId: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: instalacionKeys.ordenesRetiro(fraccionamientoId),
    queryFn: ({ signal }) => listarOrdenesParaRetiro(fraccionamientoId, signal),
    enabled: Boolean(fraccionamientoId) && enabled,
  })
}

export function useDarDeAltaCaseta(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosAltaCaseta) => darDeAltaCaseta(fraccionamientoId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: instalacionKeys.casetas(fraccionamientoId) })
    },
  })
}

export function useDarDeAltaControlador(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ casetaId, datos }: { casetaId: string; datos: DatosAltaControlador }) =>
      darDeAltaControlador(fraccionamientoId, casetaId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: instalacionKeys.casetas(fraccionamientoId) })
    },
  })
}

export function useDarDeAltaCarril(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ casetaId, datos }: { casetaId: string; datos: DatosAltaCarril }) =>
      darDeAltaCarril(fraccionamientoId, casetaId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: instalacionKeys.casetas(fraccionamientoId) })
    },
  })
}

export function useDarDeAltaLector(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ carrilId, datos }: { carrilId: string; datos: DatosAltaLector }) =>
      darDeAltaLector(fraccionamientoId, carrilId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: instalacionKeys.casetas(fraccionamientoId) })
    },
  })
}

/** Mutación con `gcTime: 0` para no retener el código de vinculación ni el del autenticador en caché. */
export function usePedirCodigoVinculacionTablet(fraccionamientoId: string) {
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ casetaId, datos }: { casetaId: string; datos: DatosCodigoVinculacionTablet }) =>
      pedirCodigoVinculacionTablet(fraccionamientoId, casetaId, datos),
  })
}

/** Mutación con `gcTime: 0` para no retener el código de vinculación ni el del autenticador en caché. */
export function usePedirCodigoVinculacionControlador(fraccionamientoId: string) {
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({
      controladorId,
      datos,
    }: {
      controladorId: string
      datos: DatosCodigoVinculacionControlador
    }) => pedirCodigoVinculacionControlador(fraccionamientoId, controladorId, datos),
  })
}

export function useConfirmarVinculacionControlador(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ controladorId, datos }: { controladorId: string; datos: DatosConfirmarVinculacion }) =>
      confirmarVinculacionControlador(fraccionamientoId, controladorId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: instalacionKeys.casetas(fraccionamientoId) })
    },
  })
}

export function useRetirarCertificadoControlador(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ controladorId, datos }: { controladorId: string; datos: DatosRetirarCertificado }) =>
      retirarCertificadoControlador(fraccionamientoId, controladorId, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: instalacionKeys.casetas(fraccionamientoId) }),
        queryClient.invalidateQueries({ queryKey: instalacionKeys.ordenesRetiro(fraccionamientoId) }),
      ])
    },
  })
}

export function useListaCentinelas(
  fraccionamientoId: string,
  pagina: number,
  { porPagina = POR_PAGINA_CENTINELAS, enabled = true } = {},
) {
  return useQuery({
    queryKey: instalacionKeys.centinelasLista(fraccionamientoId, pagina, porPagina),
    queryFn: ({ signal }) => listarCentinelas(fraccionamientoId, { pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    enabled: Boolean(fraccionamientoId) && enabled,
  })
}

/** Todos los Centinelas vigentes del fraccionamiento, para saber qué equipos del inventario ya están enlazados. */
export function useTodosLosCentinelas(fraccionamientoId: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: instalacionKeys.centinelasTodos(fraccionamientoId),
    queryFn: ({ signal }) => listarTodosLosCentinelas(fraccionamientoId, signal),
    enabled: Boolean(fraccionamientoId) && enabled,
  })
}

export function useDarDeAltaCentinela(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosAltaCentinela) => darDeAltaCentinela(fraccionamientoId, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: instalacionKeys.centinelas(fraccionamientoId) }),
        queryClient.invalidateQueries({ queryKey: equipoKeys.all }),
        queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.equipos(fraccionamientoId) }),
      ])
    },
  })
}

export function useDarDeBajaCentinela(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ centinelaId, datos }: { centinelaId: string; datos: DatosBajaCentinela }) =>
      darDeBajaCentinela(fraccionamientoId, centinelaId, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: instalacionKeys.centinelas(fraccionamientoId) }),
        queryClient.invalidateQueries({ queryKey: equipoKeys.all }),
        queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.equipos(fraccionamientoId) }),
      ])
    },
  })
}
