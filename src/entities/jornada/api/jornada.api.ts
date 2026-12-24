import { apiClient } from '@/lib/api/client'
import { isNotFound } from '@/lib/api/errors'

import {
  esquemaCobertura,
  esquemaLimitesJornada,
  esquemaListaAsistencia,
  horasSemanalesValidas,
  type CoberturaFraccionamiento,
  type DatosCapturaLimitesJornada,
  type FiltrosAsistencia,
  type FiltrosCobertura,
  type LimitesJornada,
  type ListaAsistencia,
} from '../types'

export const POR_PAGINA_ASISTENCIA = 20

/** Consulta paginada de asistencia por fraccionamiento y rango de fechas (1 a 93 días). */
export async function listarAsistencia(
  filtros: FiltrosAsistencia,
  signal?: AbortSignal,
): Promise<ListaAsistencia> {
  const respuesta = await apiClient.GET('/empresa/asistencia', {
    params: {
      query: {
        pagina: filtros.pagina,
        porPagina: filtros.porPagina ?? POR_PAGINA_ASISTENCIA,
        fraccionamientoId: filtros.fraccionamientoId,
        desde: filtros.desde,
        hasta: filtros.hasta,
        ...(filtros.guardiaEmpresaId ? { guardiaEmpresaId: filtros.guardiaEmpresaId } : {}),
        ...(filtros.casetaId ? { casetaId: filtros.casetaId } : {}),
      },
    },
    signal,
  })
  return esquemaListaAsistencia.parse(respuesta)
}

/** Obtiene los límites de jornada de un año; si aún no se capturan (404), devuelve `null`. */
export async function obtenerLimitesJornada(
  anio: number,
  signal?: AbortSignal,
): Promise<LimitesJornada | null> {
  try {
    const respuesta = await apiClient.GET('/empresa/limites-jornada/{anio}', {
      params: { path: { anio } },
      signal,
    })
    return esquemaLimitesJornada.parse(respuesta)
  } catch (error) {
    if (isNotFound(error)) return null
    throw error
  }
}

/** Crea o reemplaza la jornada máxima y el tope de horas extra semanales de un año. */
export async function guardarLimitesJornada(
  anio: number,
  datos: DatosCapturaLimitesJornada,
): Promise<LimitesJornada> {
  const jornadaSemanalHoras = horasSemanalesValidas(datos.jornadaSemanalHoras)
  const horasExtraSemanalesHoras = horasSemanalesValidas(datos.horasExtraSemanalesHoras)
  const respuesta = await apiClient.PUT('/empresa/limites-jornada/{anio}', {
    params: { path: { anio } },
    body: {
      jornadaSemanalHoras: jornadaSemanalHoras ?? Number(datos.jornadaSemanalHoras),
      horasExtraSemanalesHoras: horasExtraSemanalesHoras ?? Number(datos.horasExtraSemanalesHoras),
    },
  })
  return esquemaLimitesJornada.parse(respuesta)
}

/** Consulta las horas sin guardia de cada caseta y día de un fraccionamiento (1 a 31 días). */
export async function obtenerCoberturaFraccionamiento(
  filtros: FiltrosCobertura,
  signal?: AbortSignal,
): Promise<CoberturaFraccionamiento> {
  const respuesta = await apiClient.GET('/empresa/fraccionamientos/{fraccionamientoId}/cobertura', {
    params: {
      path: { fraccionamientoId: filtros.fraccionamientoId },
      query: {
        desde: filtros.desde,
        hasta: filtros.hasta,
        ...(filtros.casetaId ? { casetaId: filtros.casetaId } : {}),
      },
    },
    signal,
  })
  return esquemaCobertura.parse(respuesta)
}
