import { apiClient } from '@/lib/api/client'

import {
  esquemaLevantamiento,
  esquemaListaLevantamientos,
  esquemaListaOrdenesServicio,
  esquemaOrdenServicio,
  parsearDistanciaLevantamiento,
  type DatosAbrirOrden,
  type DatosCancelarOrden,
  type DatosCerrarOrden,
  type DatosRegistrarLevantamiento,
  type FiltrosListaOrdenesServicio,
  type Levantamiento,
  type ListaLevantamientos,
  type ListaOrdenesServicio,
  type OrdenServicio,
} from '../types'

export const POR_PAGINA_ORDENES = 20
export const POR_PAGINA_LEVANTAMIENTOS = 20

/** Lista paginada de órdenes de servicio de todos los fraccionamientos, filtrada por fraccionamiento, tipo y estado. */
export async function listarOrdenesServicio(
  { pagina, porPagina = POR_PAGINA_ORDENES, fraccionamientoId, tipo, estado }: FiltrosListaOrdenesServicio,
  signal?: AbortSignal,
): Promise<ListaOrdenesServicio> {
  const respuesta = await apiClient.GET('/empresa/ordenes-servicio', {
    params: {
      query: {
        pagina,
        porPagina,
        ...(fraccionamientoId ? { fraccionamientoId } : {}),
        ...(tipo ? { tipo } : {}),
        ...(estado ? { estado } : {}),
      },
    },
    signal,
  })
  return esquemaListaOrdenesServicio.parse(respuesta)
}

/** Abre una orden de servicio (sin código del autenticador). */
export async function abrirOrdenServicio(datos: DatosAbrirOrden): Promise<OrdenServicio> {
  const casetaId = datos.casetaId.trim()
  const reporteEquipoId = datos.reporteEquipoId.trim()
  const respuesta = await apiClient.POST('/empresa/ordenes-servicio', {
    body: {
      fraccionamientoId: datos.fraccionamientoId,
      tipo: datos.tipo,
      ...(casetaId ? { casetaId } : {}),
      equipos: datos.equipos,
      ...(datos.tipo === 'reemplazo' ? { equiposNuevos: datos.equiposNuevos } : {}),
      ...(reporteEquipoId ? { reporteEquipoId } : {}),
    },
  })
  return esquemaOrdenServicio.parse(respuesta)
}

/** Cierra una orden de servicio abierta (acción crítica con código del autenticador). */
export async function cerrarOrdenServicio(
  ordenServicioId: string,
  datos: DatosCerrarOrden,
): Promise<OrdenServicio> {
  const respuesta = await apiClient.POST('/empresa/ordenes-servicio/{ordenServicioId}/cierre', {
    params: { path: { ordenServicioId } },
    body: {
      codigo: datos.codigo,
      ...(datos.tablets && datos.tablets.length > 0 ? { tablets: datos.tablets } : {}),
    },
  })
  return esquemaOrdenServicio.parse(respuesta)
}

/** Cancela una orden de servicio abierta (acción crítica con código del autenticador). */
export async function cancelarOrdenServicio(
  ordenServicioId: string,
  datos: DatosCancelarOrden,
): Promise<OrdenServicio> {
  const textoLimpio = datos.texto.trim()
  const respuesta = await apiClient.POST('/empresa/ordenes-servicio/{ordenServicioId}/cancelacion', {
    params: { path: { ordenServicioId } },
    body: {
      codigo: datos.codigo,
      motivo: textoLimpio ? { clave: datos.clave, texto: textoLimpio } : { clave: datos.clave },
    },
  })
  return esquemaOrdenServicio.parse(respuesta)
}

/** Lista paginada de levantamientos de un fraccionamiento, del más reciente al más antiguo. */
export async function listarLevantamientos(
  fraccionamientoId: string,
  { pagina, porPagina = POR_PAGINA_LEVANTAMIENTOS }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaLevantamientos> {
  const respuesta = await apiClient.GET('/empresa/fraccionamientos/{fraccionamientoId}/levantamientos', {
    params: {
      path: { fraccionamientoId },
      query: { pagina, porPagina },
    },
    signal,
  })
  return esquemaListaLevantamientos.parse(respuesta)
}

/** Registra un levantamiento técnico en un fraccionamiento (sin código del autenticador). */
export async function registrarLevantamiento(
  fraccionamientoId: string,
  datos: DatosRegistrarLevantamiento,
): Promise<Levantamiento> {
  const casetaId = datos.casetaId.trim()
  const distanciaLecturaMetros = parsearDistanciaLevantamiento(datos.distanciaLecturaMetros)
  if (distanciaLecturaMetros === null) throw new Error('Distancia inválida')

  const respuesta = await apiClient.POST('/empresa/fraccionamientos/{fraccionamientoId}/levantamientos', {
    params: { path: { fraccionamientoId } },
    body: {
      ...(casetaId ? { casetaId } : {}),
      marcaPluma: datos.marcaPluma.trim(),
      tipoRed: datos.tipoRed,
      electricidad: datos.electricidad.trim(),
      distanciaLecturaMetros,
    },
  })
  return esquemaLevantamiento.parse(respuesta)
}
