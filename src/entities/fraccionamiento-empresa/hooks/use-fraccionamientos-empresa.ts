import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { ApiError } from '@/lib/api/client'

import {
  actualizarPermiteGuardiasPropios,
  cambiarContratoFraccionamiento,
  darDeAltaAdministrador,
  darDeBajaAdministrador,
  darDeBajaFraccionamiento,
  desconectarEquipoFraccionamiento,
  listarEquipoPorRecuperarDelCliente,
  listarEquiposFraccionamiento,
  listarFraccionamientos,
  listarTodosLosEquiposFraccionamiento,
  listarTodosLosFraccionamientos,
  obtenerFichaFraccionamiento,
  POR_PAGINA_EQUIPOS_FRACCIONAMIENTO,
  POR_PAGINA_FRACCIONAMIENTOS,
  reactivarFraccionamiento,
} from '../api/fraccionamientos-empresa.api'
import type {
  DatosAltaAdministrador,
  DatosBajaAdministrador,
  DatosCambioContrato,
  DatosCodigoFraccionamiento,
  DatosDesconectarEquipo,
  DatosPermiteGuardiasPropios,
} from '../types'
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

/** Todos los fraccionamientos, para los selectores de otras pantallas. */
export function useOpcionesFraccionamientos({ enabled = true } = {}) {
  return useQuery({
    queryKey: fraccionamientosEmpresaKeys.opciones(),
    queryFn: ({ signal }) => listarTodosLosFraccionamientos(signal),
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

/**
 * Da de baja el fraccionamiento. Ante `baja-sin-cerrar-sesiones`, la baja sí quedó hecha: recarga la ficha
 * y el listado para reflejar el estado mientras permite repetirla para cerrar sesiones pendientes.
 */
export function useDarDeBajaFraccionamiento(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosCodigoFraccionamiento) => darDeBajaFraccionamiento(fraccionamientoId, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.listas() }),
        queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.ficha(fraccionamientoId) }),
      ])
    },
    onError: async (error) => {
      if (error instanceof ApiError && error.slug === 'baja-sin-cerrar-sesiones') {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.listas() }),
          queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.ficha(fraccionamientoId) }),
        ])
      }
    },
  })
}

/** Reactiva un fraccionamiento dado de baja. */
export function useReactivarFraccionamiento(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosCodigoFraccionamiento) => reactivarFraccionamiento(fraccionamientoId, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.listas() }),
        queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.ficha(fraccionamientoId) }),
      ])
    },
  })
}

/** Pasa un fraccionamiento a otro contrato vigente e invalida sus consultas. */
export function useCambiarContratoFraccionamiento(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosCambioContrato) => cambiarContratoFraccionamiento(fraccionamientoId, datos),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.listas() }),
        queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.ficha(fraccionamientoId) }),
      ])
    },
  })
}

/** Activa o desactiva si el fraccionamiento puede administrar sus propios guardias. */
export function useActualizarPermiteGuardiasPropios(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosPermiteGuardiasPropios) =>
      actualizarPermiteGuardiasPropios(fraccionamientoId, datos),
    onSuccess: async (fichaActualizada) => {
      queryClient.setQueryData(fraccionamientosEmpresaKeys.ficha(fraccionamientoId), fichaActualizada)
      await queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.listas() })
    },
  })
}

export function useListaEquiposFraccionamiento(
  fraccionamientoId: string,
  pagina: number,
  { porPagina = POR_PAGINA_EQUIPOS_FRACCIONAMIENTO, enabled = true } = {},
) {
  return useQuery({
    queryKey: fraccionamientosEmpresaKeys.equiposLista(fraccionamientoId, pagina, porPagina),
    queryFn: ({ signal }) => listarEquiposFraccionamiento(fraccionamientoId, { pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    enabled: Boolean(fraccionamientoId) && enabled,
  })
}

/** Todo el equipo asignado al fraccionamiento, para selectores de instalación y reemplazo. */
export function useTodosLosEquiposFraccionamiento(fraccionamientoId: string, { enabled = true } = {}) {
  return useQuery({
    queryKey: fraccionamientosEmpresaKeys.equiposTodos(fraccionamientoId),
    queryFn: ({ signal }) => listarTodosLosEquiposFraccionamiento(fraccionamientoId, signal),
    enabled: Boolean(fraccionamientoId) && enabled,
  })
}

/** Lo que la empresa debe recoger de un cliente; se pide después de darlo de baja. */
export function useEquipoPorRecuperarDelCliente(clienteId: string) {
  return useQuery({
    queryKey: fraccionamientosEmpresaKeys.porRecuperar(clienteId),
    queryFn: ({ signal }) => listarEquipoPorRecuperarDelCliente(clienteId, signal),
  })
}

/** Desconecta un equipo en un fraccionamiento dado de baja. */
export function useDesconectarEquipoFraccionamiento(fraccionamientoId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ equipoId, datos }: { equipoId: string; datos: DatosDesconectarEquipo }) =>
      desconectarEquipoFraccionamiento(fraccionamientoId, equipoId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: fraccionamientosEmpresaKeys.equipos(fraccionamientoId),
      })
    },
  })
}
