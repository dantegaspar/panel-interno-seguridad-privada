import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  asignarGuardiaPlantilla,
  enlazarGuardiaPlantilla,
  listarGuardiasFraccionamiento,
  listarRetirosGuardia,
  obtenerGuardiaFraccionamiento,
  POR_PAGINA_GUARDIAS,
  restablecerPinGuardia,
  terminarAsignacionGuardia,
} from '../api/guardia-empresa.api'
import type {
  DatosCrearAsignacionGuardia,
  DatosEnlazarGuardia,
  DatosRestablecerPin,
  DatosTerminarAsignacionGuardia,
} from '../types'
import { guardiaEmpresaKeys } from './guardia-empresa.keys'

export function useListaRetirosGuardia(
  pagina: number,
  { porPagina = POR_PAGINA_GUARDIAS, enabled = true } = {},
) {
  return useQuery({
    queryKey: guardiaEmpresaKeys.listaRetiros(pagina, porPagina),
    queryFn: ({ signal }) => listarRetirosGuardia({ pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

export function useListaGuardiasFraccionamiento(
  fraccionamientoId: string,
  pagina: number,
  { porPagina = POR_PAGINA_GUARDIAS, enabled = true } = {},
) {
  return useQuery({
    queryKey: guardiaEmpresaKeys.listaGuardias(fraccionamientoId, pagina, porPagina),
    queryFn: ({ signal }) => listarGuardiasFraccionamiento(fraccionamientoId, { pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    enabled: Boolean(fraccionamientoId) && enabled,
  })
}

export function useFichaGuardiaFraccionamiento(
  fraccionamientoId: string | null,
  guardiaId: string | null,
  { enabled = true } = {},
) {
  return useQuery({
    queryKey: guardiaEmpresaKeys.fichaGuardia(fraccionamientoId ?? '', guardiaId ?? ''),
    queryFn: ({ signal }) => obtenerGuardiaFraccionamiento(fraccionamientoId!, guardiaId!, signal),
    enabled: Boolean(fraccionamientoId && guardiaId) && enabled,
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener ni código ni PIN. */
export function useRestablecerPinGuardia() {
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({
      fraccionamientoId,
      guardiaId,
      datos,
    }: {
      fraccionamientoId: string
      guardiaId: string
      datos: DatosRestablecerPin
    }) => restablecerPinGuardia(fraccionamientoId, guardiaId, datos),
  })
}

/** Asigna un guardia de la plantilla; `gcTime: 0` para no retener código ni PIN en caché. */
export function useAsignarGuardiaPlantilla() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({
      guardiaEmpresaId,
      datos,
    }: {
      guardiaEmpresaId: string
      datos: DatosCrearAsignacionGuardia
    }) => asignarGuardiaPlantilla(guardiaEmpresaId, datos),
    onSuccess: async (_respuesta, { datos }) => {
      await queryClient.invalidateQueries({
        queryKey: guardiaEmpresaKeys.guardias(datos.fraccionamientoId),
      })
    },
  })
}

/** Termina una asignación de plantilla e invalida las listas de guardias cacheadas. */
export function useTerminarAsignacionGuardia() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({
      guardiaEmpresaId,
      asignacionId,
      datos,
    }: {
      guardiaEmpresaId: string
      asignacionId: string
      datos: DatosTerminarAsignacionGuardia
    }) => terminarAsignacionGuardia(guardiaEmpresaId, asignacionId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: guardiaEmpresaKeys.all })
    },
  })
}

/** Enlaza un guardia existente en un fraccionamiento con un registro de plantilla. */
export function useEnlazarGuardiaPlantilla() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ guardiaEmpresaId, datos }: { guardiaEmpresaId: string; datos: DatosEnlazarGuardia }) =>
      enlazarGuardiaPlantilla(guardiaEmpresaId, datos),
    onSuccess: async (_respuesta, { datos }) => {
      await queryClient.invalidateQueries({
        queryKey: guardiaEmpresaKeys.guardias(datos.fraccionamientoId),
      })
    },
  })
}
