import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  cambiarPrecioPaquete,
  cambiarPrecioPlan,
  darDeAltaPaquete,
  darDeAltaPlan,
  listarPaquetes,
  listarPlanes,
} from '../api/catalogo.api'
import type { DatosAltaPaquete, DatosAltaPlan, DatosCambiarPrecio } from '../types'
import { catalogoKeys } from './catalogo.keys'

export function usePlanes({ enabled = true } = {}) {
  return useQuery({
    queryKey: catalogoKeys.planes(),
    queryFn: ({ signal }) => listarPlanes(signal),
    enabled,
  })
}

export function usePaquetes({ enabled = true } = {}) {
  return useQuery({
    queryKey: catalogoKeys.paquetes(),
    queryFn: ({ signal }) => listarPaquetes(signal),
    enabled,
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useDarDeAltaPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosAltaPlan) => darDeAltaPlan(datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: catalogoKeys.planes() })
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useCambiarPrecioPlan() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ planId, datos }: { planId: string; datos: DatosCambiarPrecio }) =>
      cambiarPrecioPlan(planId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: catalogoKeys.planes() })
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useDarDeAltaPaquete() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosAltaPaquete) => darDeAltaPaquete(datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: catalogoKeys.paquetes() })
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useCambiarPrecioPaquete() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ paqueteId, datos }: { paqueteId: string; datos: DatosCambiarPrecio }) =>
      cambiarPrecioPaquete(paqueteId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: catalogoKeys.paquetes() })
    },
  })
}
