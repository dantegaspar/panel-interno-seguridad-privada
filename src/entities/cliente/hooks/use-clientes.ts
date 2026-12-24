import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { ApiError } from '@/lib/api/client'

import {
  actualizarCliente,
  actualizarContrato,
  darDeAltaCliente,
  darDeAltaContrato,
  darDeAltaFraccionamientoContrato,
  darDeBajaCliente,
  listarClientes,
  listarContratosCliente,
  listarTodosLosClientes,
  obtenerFichaCliente,
  POR_PAGINA_CLIENTES,
  reactivarCliente,
} from '../api/cliente.api'
import type {
  Cliente,
  Contrato,
  DatosAltaCliente,
  DatosAltaFraccionamientoContrato,
  DatosBajaCliente,
  DatosEditarCliente,
  DatosFormularioContrato,
  DatosReactivarCliente,
} from '../types'
import { clienteKeys } from './cliente.keys'

const FRACCIONAMIENTOS_EMPRESA_KEY = ['fraccionamientos-empresa'] as const

export function useListaClientes(pagina: number, { porPagina = POR_PAGINA_CLIENTES, enabled = true } = {}) {
  return useQuery({
    queryKey: clienteKeys.lista(pagina, porPagina),
    queryFn: ({ signal }) => listarClientes({ pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** Todos los clientes, para los selectores de otras pantallas. */
export function useOpcionesClientes({ enabled = true } = {}) {
  return useQuery({
    queryKey: clienteKeys.opciones(),
    queryFn: ({ signal }) => listarTodosLosClientes(signal),
    enabled,
  })
}

export function useFichaCliente(clienteId: string | null, { enabled = true } = {}) {
  return useQuery({
    queryKey: clienteKeys.ficha(clienteId ?? ''),
    queryFn: ({ signal }) => obtenerFichaCliente(clienteId!, signal),
    enabled: Boolean(clienteId) && enabled,
  })
}

export function useContratosCliente(clienteId: string | null, { enabled = true } = {}) {
  return useQuery({
    queryKey: clienteKeys.contratos(clienteId ?? ''),
    queryFn: ({ signal }) => listarContratosCliente(clienteId!, signal),
    enabled: Boolean(clienteId) && enabled,
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useDarDeAltaCliente() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosAltaCliente) => darDeAltaCliente(datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: clienteKeys.listas() })
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useActualizarCliente(clienteId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ actual, datos }: { actual: Cliente; datos: DatosEditarCliente }) =>
      actualizarCliente(clienteId, actual, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: clienteKeys.listas() }),
        queryClient.invalidateQueries({ queryKey: clienteKeys.ficha(clienteId) }),
      ])
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useDarDeBajaCliente(clienteId: string) {
  const queryClient = useQueryClient()
  const invalidar = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: clienteKeys.listas() }),
      queryClient.invalidateQueries({ queryKey: clienteKeys.ficha(clienteId) }),
      queryClient.invalidateQueries({ queryKey: clienteKeys.contratos(clienteId) }),
      queryClient.invalidateQueries({ queryKey: FRACCIONAMIENTOS_EMPRESA_KEY }),
    ])

  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosBajaCliente) => darDeBajaCliente(clienteId, datos),
    onSuccess: async () => {
      await invalidar()
    },
    onError: async (error) => {
      // Si la baja quedó a medias (500 baja-cliente-sin-terminar), el cliente ya cambió de estado en el sistema.
      if (error instanceof ApiError && error.slug === 'baja-cliente-sin-terminar') {
        await invalidar()
      }
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useReactivarCliente(clienteId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosReactivarCliente) => reactivarCliente(clienteId, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: clienteKeys.listas() }),
        queryClient.invalidateQueries({ queryKey: clienteKeys.ficha(clienteId) }),
        queryClient.invalidateQueries({ queryKey: clienteKeys.contratos(clienteId) }),
      ])
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useDarDeAltaContrato(clienteId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosFormularioContrato) => darDeAltaContrato(clienteId, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: clienteKeys.ficha(clienteId) }),
        queryClient.invalidateQueries({ queryKey: clienteKeys.contratos(clienteId) }),
      ])
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useActualizarContrato(clienteId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({
      contratoId,
      actual,
      datos,
    }: {
      contratoId: string
      actual: Contrato
      datos: DatosFormularioContrato
    }) => actualizarContrato(contratoId, actual, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: clienteKeys.ficha(clienteId) }),
        queryClient.invalidateQueries({ queryKey: clienteKeys.contratos(clienteId) }),
      ])
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useDarDeAltaFraccionamientoContrato(clienteId: string) {
  const queryClient = useQueryClient()
  const invalidar = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: clienteKeys.ficha(clienteId) }),
      queryClient.invalidateQueries({ queryKey: clienteKeys.contratos(clienteId) }),
      queryClient.invalidateQueries({ queryKey: FRACCIONAMIENTOS_EMPRESA_KEY }),
    ])

  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ contratoId, datos }: { contratoId: string; datos: DatosAltaFraccionamientoContrato }) =>
      darDeAltaFraccionamientoContrato(contratoId, datos),
    onSuccess: async () => {
      await invalidar()
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.slug === 'alta-sin-ficha') {
        await invalidar()
      }
    },
  })
}
