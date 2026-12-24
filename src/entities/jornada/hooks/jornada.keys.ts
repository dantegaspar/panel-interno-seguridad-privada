import type { FiltrosAsistencia, FiltrosCobertura } from '../types'

/** Llaves de caché de TanStack Query para asistencia, límites de jornada y cobertura. */
export const jornadaKeys = {
  all: ['jornada'] as const,
  asistencias: () => [...jornadaKeys.all, 'asistencia'] as const,
  asistencia: (filtros: FiltrosAsistencia) => [...jornadaKeys.asistencias(), filtros] as const,
  limites: () => [...jornadaKeys.all, 'limites'] as const,
  limitesAnio: (anio: number) => [...jornadaKeys.limites(), anio] as const,
  coberturas: () => [...jornadaKeys.all, 'cobertura'] as const,
  cobertura: (filtros: FiltrosCobertura) => [...jornadaKeys.coberturas(), filtros] as const,
}
