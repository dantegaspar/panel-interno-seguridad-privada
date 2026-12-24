import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  guardarLimitesJornada,
  listarAsistencia,
  obtenerCoberturaFraccionamiento,
  obtenerLimitesJornada,
  POR_PAGINA_ASISTENCIA,
} from '../api/jornada.api'
import type { DatosCapturaLimitesJornada, FiltrosAsistencia, FiltrosCobertura } from '../types'
import { jornadaKeys } from './jornada.keys'

export function useListaAsistencia(
  filtros: FiltrosAsistencia,
  { enabled = true }: { enabled?: boolean } = {},
) {
  const porPagina = filtros.porPagina ?? POR_PAGINA_ASISTENCIA
  const normalizados: FiltrosAsistencia = { ...filtros, porPagina }
  return useQuery({
    queryKey: jornadaKeys.asistencia(normalizados),
    queryFn: ({ signal }) => listarAsistencia(normalizados, signal),
    placeholderData: keepPreviousData,
    enabled: Boolean(filtros.fraccionamientoId && filtros.desde && filtros.hasta) && enabled,
  })
}

export function useLimitesJornada(anio: number, { enabled = true }: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: jornadaKeys.limitesAnio(anio),
    queryFn: ({ signal }) => obtenerLimitesJornada(anio, signal),
    enabled,
  })
}

export function useGuardarLimitesJornada(anio: number) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    mutationFn: (datos: DatosCapturaLimitesJornada) => guardarLimitesJornada(anio, datos),
    onSuccess: async (respuesta) => {
      queryClient.setQueryData(jornadaKeys.limitesAnio(anio), respuesta)
      await queryClient.invalidateQueries({ queryKey: jornadaKeys.limitesAnio(anio) })
    },
  })
}

export function useCoberturaFraccionamiento(
  filtros: FiltrosCobertura,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: jornadaKeys.cobertura(filtros),
    queryFn: ({ signal }) => obtenerCoberturaFraccionamiento(filtros, signal),
    enabled: Boolean(filtros.fraccionamientoId && filtros.desde && filtros.hasta) && enabled,
  })
}
