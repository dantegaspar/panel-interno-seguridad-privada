import { apiClient } from '@/lib/api/client'

import {
  esquemaAsignacionConAvisos,
  esquemaAsignacionCreada,
  esquemaGuardiaFraccionamiento,
  esquemaListaGuardiasFraccionamiento,
  esquemaListaRetirosGuardia,
  esquemaRespuestaRestablecerPin,
  type AsignacionConAvisos,
  type AsignacionCreada,
  type DatosCrearAsignacionGuardia,
  type DatosEnlazarGuardia,
  type DatosRestablecerPin,
  type DatosTerminarAsignacionGuardia,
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

/** Asigna un guardia de la plantilla a un fraccionamiento; devuelve el PIN una sola vez si empieza hoy. */
export async function asignarGuardiaPlantilla(
  guardiaEmpresaId: string,
  datos: DatosCrearAsignacionGuardia,
): Promise<AsignacionCreada> {
  const fin = datos.fin?.trim()
  const respuesta = await apiClient.POST('/empresa/guardias/{guardiaEmpresaId}/asignaciones', {
    params: { path: { guardiaEmpresaId } },
    body: {
      codigo: datos.codigo,
      fraccionamientoId: datos.fraccionamientoId,
      inicio: datos.inicio,
      ...(fin ? { fin } : {}),
    },
  })
  return esquemaAsignacionCreada.parse(respuesta)
}

/** Termina de inmediato una asignación vigente de un guardia de la plantilla (204 sin cuerpo). */
export async function terminarAsignacionGuardia(
  guardiaEmpresaId: string,
  asignacionId: string,
  datos: DatosTerminarAsignacionGuardia,
): Promise<void> {
  await apiClient.POST('/empresa/guardias/{guardiaEmpresaId}/asignaciones/{asignacionId}/fin', {
    params: { path: { guardiaEmpresaId, asignacionId } },
    body: { codigo: datos.codigo },
  })
}

/** Enlaza un guardia ya existente en un fraccionamiento con un guardia de la plantilla sin cambiar su PIN. */
export async function enlazarGuardiaPlantilla(
  guardiaEmpresaId: string,
  datos: DatosEnlazarGuardia,
): Promise<AsignacionConAvisos> {
  const respuesta = await apiClient.POST('/empresa/guardias/{guardiaEmpresaId}/enlace', {
    params: { path: { guardiaEmpresaId } },
    body: {
      codigo: datos.codigo,
      fraccionamientoId: datos.fraccionamientoId,
      guardiaId: datos.guardiaId,
    },
  })
  return esquemaAsignacionConAvisos.parse(respuesta)
}
