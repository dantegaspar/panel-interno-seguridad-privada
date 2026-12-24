import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'

import {
  listarGuardiasFraccionamiento,
  listarRetirosGuardia,
  obtenerGuardiaFraccionamiento,
  POR_PAGINA_GUARDIAS,
  restablecerPinGuardia,
} from '../api/guardia-empresa.api'
import type { DatosRestablecerPin } from '../types'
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
