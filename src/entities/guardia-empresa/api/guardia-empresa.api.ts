import { apiClient } from '@/lib/api/client'

import {
  esquemaGuardiaFraccionamiento,
  esquemaListaGuardiasFraccionamiento,
  esquemaListaRetirosGuardia,
  esquemaRespuestaRestablecerPin,
  type DatosRestablecerPin,
  type GuardiaFraccionamiento,
  type ListaGuardiasFraccionamiento,
  type ListaRetirosGuardia,
  type RespuestaRestablecerPin,
} from '../types'

export const POR_PAGINA_GUARDIAS = 20

/** Lista paginada de retiros de guardias en todos los fraccionamientos. */
export async function listarRetirosGuardia(
  { pagina, porPagina = POR_PAGINA_GUARDIAS }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaRetirosGuardia> {
  const respuesta = await apiClient.GET('/empresa/retiros-guardia', {
    params: { query: { pagina, porPagina } },
    signal,
  })
  return esquemaListaRetirosGuardia.parse(respuesta)
}

/** Lista paginada de guardias vigentes de un fraccionamiento. */
export async function listarGuardiasFraccionamiento(
  fraccionamientoId: string,
  { pagina, porPagina = POR_PAGINA_GUARDIAS }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaGuardiasFraccionamiento> {
  const respuesta = await apiClient.GET('/empresa/fraccionamientos/{fraccionamientoId}/guardias', {
    params: { path: { fraccionamientoId }, query: { pagina, porPagina } },
    signal,
  })
  return esquemaListaGuardiasFraccionamiento.parse(respuesta)
}

/** Ficha de un guardia de un fraccionamiento (sin PIN). */
export async function obtenerGuardiaFraccionamiento(
  fraccionamientoId: string,
  guardiaId: string,
  signal?: AbortSignal,
): Promise<GuardiaFraccionamiento> {
  const respuesta = await apiClient.GET(
    '/empresa/fraccionamientos/{fraccionamientoId}/guardias/{guardiaId}',
    {
      params: { path: { fraccionamientoId, guardiaId } },
      signal,
    },
  )
  return esquemaGuardiaFraccionamiento.parse(respuesta)
}

/** Restablece el PIN de un guardia y devuelve el nuevo PIN una sola vez. */
export async function restablecerPinGuardia(
  fraccionamientoId: string,
  guardiaId: string,
  datos: DatosRestablecerPin,
): Promise<RespuestaRestablecerPin> {
  const respuesta = await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/guardias/{guardiaId}/restablecer-pin',
    {
      params: { path: { fraccionamientoId, guardiaId } },
      body: { codigo: datos.codigo },
    },
  )
  return esquemaRespuestaRestablecerPin.parse(respuesta)
}
