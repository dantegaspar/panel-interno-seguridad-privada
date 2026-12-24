import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  confirmarVinculacionControlador,
  darDeAltaCarril,
  darDeAltaCaseta,
  darDeAltaControlador,
  darDeAltaLector,
  listarOrdenesParaRetiro,
  obtenerCasetasInstalacion,
  pedirCodigoVinculacionControlador,
  pedirCodigoVinculacionTablet,
  retirarCertificadoControlador,
} from '../api/instalacion.api'
import type {
  DatosAltaCarril,
  DatosAltaCaseta,
  DatosAltaControlador,
  DatosAltaLector,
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
