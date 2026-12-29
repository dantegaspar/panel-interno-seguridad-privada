import { apiClient } from '@/lib/api/client'

import {
  esquemaListaAccionesPersonal,
  type FiltrosAccionesPersonal,
  type ListaAccionesPersonal,
} from '../types'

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

  const respuesta = await apiClient.GET('/empresa/acciones', {
    params: { query },
    signal,
  })
  return esquemaListaAccionesPersonal.parse(respuesta)
}
