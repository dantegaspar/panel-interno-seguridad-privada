import { apiClient } from '@/lib/api/client'
import type { ApiClient } from '@/lib/api/http/api-client'

import {
  esquemaListaAccionesPersonal,
  type FiltrosAccionesPersonal,
  type ListaAccionesPersonal,
} from '../types'

/**
 * Contrato local temporal para aceptar las acciones nuevas de bitácora mientras se
 * actualizan contracts/api/openapi.json y src/types/api.d.ts.
 */
interface RutasAccionesPendientes {
  '/empresa/acciones': {
    get: {
      parameters: {
        query?: {
          pagina?: number
          porPagina?: number
          desde?: string
          hasta?: string
          clienteId?: string
          fraccionamientoId?: string
          personalId?: string
          accion?: FiltrosAccionesPersonal['accion']
        }
      }
      responses: {
        200: {
          content: {
            'application/json': unknown
          }
        }
      }
    }
  }
}

const clienteAccionesPendiente = apiClient as unknown as ApiClient<RutasAccionesPendientes>

export const POR_PAGINA_ACCIONES = 20

/** Consulta la bitácora completa de acciones del personal (solo Dirección). */
export async function listarAccionesPersonal(
  filtros: FiltrosAccionesPersonal,
  signal?: AbortSignal,
): Promise<ListaAccionesPersonal> {
  const query: {
    pagina: number
    porPagina: number
    desde?: string
    hasta?: string
    clienteId?: string
    fraccionamientoId?: string
    personalId?: string
    accion?: FiltrosAccionesPersonal['accion']
  } = {
    pagina: filtros.pagina,
    porPagina: filtros.porPagina ?? POR_PAGINA_ACCIONES,
  }
  if (filtros.desde) query.desde = filtros.desde
  if (filtros.hasta) query.hasta = filtros.hasta
  if (filtros.clienteId) query.clienteId = filtros.clienteId
  if (filtros.fraccionamientoId) query.fraccionamientoId = filtros.fraccionamientoId
  if (filtros.personalId) query.personalId = filtros.personalId
  if (filtros.accion) query.accion = filtros.accion

  const respuesta = await clienteAccionesPendiente.GET('/empresa/acciones', {
    params: { query },
    signal,
  })
  return esquemaListaAccionesPersonal.parse(respuesta)
}
