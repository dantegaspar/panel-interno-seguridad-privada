import { apiClient } from '@/lib/api/client'
import type { ApiClient } from '@/lib/api/http/api-client'

import {
  esquemaCarrilInstalado,
  esquemaCasetasInstalacion,
  esquemaCentinelaDadoDeAlta,
  esquemaCodigoVinculacionControladorRespuesta,
  esquemaCodigoVinculacionTabletRespuesta,
  esquemaControladorConectado,
  esquemaControladorInstalado,
  esquemaLectorInstalado,
  esquemaListaCentinelas,
  esquemaListaOrdenesServicio,
  esquemaRespuestaAltaCaseta,
  type CarrilInstalado,
  type CasetasInstalacion,
  type CentinelaDadoDeAlta,
  type CentinelaInstalado,
  type CodigoVinculacionControladorRespuesta,
  type CodigoVinculacionTabletRespuesta,
  type ControladorConectado,
  type ControladorInstalado,
  type DatosAltaCarril,
  type DatosAltaCaseta,
  type DatosAltaCentinela,
  type DatosAltaControlador,
  type DatosAltaLector,
  type DatosBajaCentinela,
  type DatosCodigoVinculacionControlador,
  type DatosCodigoVinculacionTablet,
  type DatosConfirmarVinculacion,
  type DatosRetirarCertificado,
  type LectorInstalado,
  type ListaCentinelas,
  type OrdenServicio,
  type RespuestaAltaCaseta,
} from '../types'

/**
 * Contrato local temporal para las rutas de Centinelas de un fraccionamiento
 * mientras se actualizan contracts/api/openapi.json y src/types/api.d.ts.
 */
interface RutasCentinelasPendientes {
  '/empresa/fraccionamientos/{fraccionamientoId}/centinelas': {
    get: {
      parameters: {
        path: { fraccionamientoId: string }
        query?: { pagina?: number; porPagina?: number }
      }
      responses: {
        200: {
          content: {
            'application/json': unknown
          }
        }
      }
    }
    post: {
      parameters: {
        path: { fraccionamientoId: string }
      }
      requestBody: {
        content: {
          'application/json': {
            equipoId: string
            nombre: string
            codigo: string
          }
        }
      }
      responses: {
        201: {
          content: {
            'application/json': unknown
          }
        }
      }
    }
  }
  '/empresa/fraccionamientos/{fraccionamientoId}/centinelas/{centinelaId}/baja': {
    post: {
      parameters: {
        path: { fraccionamientoId: string; centinelaId: string }
      }
      requestBody: {
        content: {
          'application/json': {
            codigo: string
          }
        }
      }
      responses: {
        204: {
          content?: never
        }
      }
    }
  }
}

const clienteCentinelasPendiente = apiClient as unknown as ApiClient<RutasCentinelasPendientes>

export const POR_PAGINA_CENTINELAS = 20

/** Consulta las casetas activas con carriles, lectores, controladores y tablets vigentes. */
export async function obtenerCasetasInstalacion(
  fraccionamientoId: string,
  signal?: AbortSignal,
): Promise<CasetasInstalacion> {
  const respuesta = await apiClient.GET('/empresa/fraccionamientos/{fraccionamientoId}/casetas', {
    params: { path: { fraccionamientoId } },
    signal,
  })
  return esquemaCasetasInstalacion.parse(respuesta)
}

/** Da de alta una caseta nueva en el fraccionamiento. */
export async function darDeAltaCaseta(
  fraccionamientoId: string,
  datos: DatosAltaCaseta,
): Promise<RespuestaAltaCaseta> {
  const respuesta = await apiClient.POST('/empresa/fraccionamientos/{fraccionamientoId}/casetas', {
    params: { path: { fraccionamientoId } },
    body: {
      nombre: datos.nombre.trim(),
      tipoRed: datos.tipoRed,
      codigo: datos.codigo,
    },
  })
  return esquemaRespuestaAltaCaseta.parse(respuesta)
}

/** Da de alta un controlador en una caseta a partir del equipo asignado al fraccionamiento. */
export async function darDeAltaControlador(
  fraccionamientoId: string,
  casetaId: string,
  datos: DatosAltaControlador,
): Promise<ControladorInstalado> {
  const respuesta = await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/casetas/{casetaId}/controladores',
    {
      params: { path: { fraccionamientoId, casetaId } },
      body: {
        equipoId: datos.equipoId,
        modelo: datos.modelo.trim(),
        tieneRespaldo4g: datos.tieneRespaldo4g,
        codigo: datos.codigo,
      },
    },
  )
  return esquemaControladorInstalado.parse(respuesta)
}

/** Da de alta un carril en una caseta, con o sin controlador vigente de la misma caseta. */
export async function darDeAltaCarril(
  fraccionamientoId: string,
  casetaId: string,
  datos: DatosAltaCarril,
): Promise<CarrilInstalado> {
  const tieneControlador = Boolean(datos.controladorId)
  const respuesta = await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/casetas/{casetaId}/carriles',
    {
      params: { path: { fraccionamientoId, casetaId } },
      body: {
        nombre: datos.nombre.trim(),
        tipo: datos.tipo,
        sentido: datos.sentido,
        uso: datos.uso,
        ...(tieneControlador
          ? {
              controladorId: datos.controladorId,
              numeroRelevador: Number(datos.numeroRelevador),
            }
          : {}),
        tieneSenalesEstado: tieneControlador ? datos.tieneSenalesEstado : false,
        codigo: datos.codigo,
      },
    },
  )
  return esquemaCarrilInstalado.parse(respuesta)
}

/** Da de alta un lector de tags en un carril vehicular con controlador y sin lector activo. */
export async function darDeAltaLector(
  fraccionamientoId: string,
  carrilId: string,
  datos: DatosAltaLector,
): Promise<LectorInstalado> {
  const respuesta = await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/carriles/{carrilId}/lectores-tags',
    {
      params: { path: { fraccionamientoId, carrilId } },
      body: {
        equipoId: datos.equipoId,
        modelo: datos.modelo.trim(),
        numeroPuerto: Number(datos.numeroPuerto),
        codigo: datos.codigo,
      },
    },
  )
  return esquemaLectorInstalado.parse(respuesta)
}

/** Solicita un código de vinculación de un uso (10 minutos) para una tablet de caseta. */
export async function pedirCodigoVinculacionTablet(
  fraccionamientoId: string,
  casetaId: string,
  datos: DatosCodigoVinculacionTablet,
): Promise<CodigoVinculacionTabletRespuesta> {
  const respuesta = await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/tablets/codigo-vinculacion',
    {
      params: { path: { fraccionamientoId } },
      body: {
        casetaId,
        nombre: datos.nombre.trim(),
        codigo: datos.codigo,
      },
    },
  )
  return esquemaCodigoVinculacionTabletRespuesta.parse(respuesta)
}

/** Solicita un código de vinculación (10 minutos) para un controlador sin certificado. */
export async function pedirCodigoVinculacionControlador(
  fraccionamientoId: string,
  controladorId: string,
  datos: DatosCodigoVinculacionControlador,
): Promise<CodigoVinculacionControladorRespuesta> {
  const respuesta = await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/controladores/{controladorId}/codigo-vinculacion',
    {
      params: { path: { fraccionamientoId, controladorId } },
      body: { codigo: datos.codigo },
    },
  )
  return esquemaCodigoVinculacionControladorRespuesta.parse(respuesta)
}

/** Confirma la vinculación del controlador con los primeros 16 caracteres hexadecimales de su huella. */
export async function confirmarVinculacionControlador(
  fraccionamientoId: string,
  controladorId: string,
  datos: DatosConfirmarVinculacion,
): Promise<ControladorConectado> {
  const respuesta = await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/controladores/{controladorId}/certificado/confirmacion',
    {
      params: { path: { fraccionamientoId, controladorId } },
      body: {
        codigo: datos.codigo,
        huella: datos.huella.trim(),
      },
    },
  )
  return esquemaControladorConectado.parse(respuesta)
}

/** Lista las órdenes de servicio abiertas del fraccionamiento que admiten retiro (reparación o reemplazo). */
export async function listarOrdenesParaRetiro(
  fraccionamientoId: string,
  signal?: AbortSignal,
): Promise<OrdenServicio[]> {
  const abiertas: OrdenServicio[] = []
  for (let pagina = 1; ; pagina += 1) {
    const respuesta = await apiClient.GET('/empresa/ordenes-servicio', {
      params: { query: { fraccionamientoId, estado: 'abierta', pagina, porPagina: 50 } },
      signal,
    })
    const valida = esquemaListaOrdenesServicio.parse(respuesta)
    abiertas.push(...valida.ordenes)
    if (valida.ordenes.length === 0 || abiertas.length >= valida.total) break
  }
  return abiertas.filter((orden) => orden.tipo === 'reparacion' || orden.tipo === 'reemplazo')
}

/** Retira el certificado de un controlador dentro de una orden de reparación o reemplazo abierta. */
export async function retirarCertificadoControlador(
  fraccionamientoId: string,
  controladorId: string,
  datos: DatosRetirarCertificado,
): Promise<void> {
  const equipoNuevoId = datos.equipoNuevoId?.trim()
  await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/controladores/{controladorId}/certificado/retiro',
    {
      params: { path: { fraccionamientoId, controladorId } },
      body: equipoNuevoId
        ? { codigo: datos.codigo, ordenServicioId: datos.ordenServicioId, equipoNuevoId }
        : { codigo: datos.codigo, ordenServicioId: datos.ordenServicioId },
    },
  )
}

/** Lista paginada de Centinelas vigentes de un fraccionamiento (funciona también en inactivos). */
export async function listarCentinelas(
  fraccionamientoId: string,
  { pagina, porPagina = POR_PAGINA_CENTINELAS }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaCentinelas> {
  const respuesta = await clienteCentinelasPendiente.GET(
    '/empresa/fraccionamientos/{fraccionamientoId}/centinelas',
    {
      params: { path: { fraccionamientoId }, query: { pagina, porPagina } },
      signal,
    },
  )
  return esquemaListaCentinelas.parse(respuesta)
}

/** Recorre todas las páginas de Centinelas vigentes para saber qué equipos del inventario ya están enlazados. */
export async function listarTodosLosCentinelas(
  fraccionamientoId: string,
  signal?: AbortSignal,
): Promise<CentinelaInstalado[]> {
  const todos: CentinelaInstalado[] = []
  for (let pagina = 1; ; pagina += 1) {
    const respuesta = await listarCentinelas(fraccionamientoId, { pagina, porPagina: 50 }, signal)
    todos.push(...respuesta.centinelas)
    if (respuesta.centinelas.length === 0 || todos.length >= respuesta.total) return todos
  }
}

/** Da de alta un Centinela fuera de servicio y lo enlaza al equipo del inventario en la misma transacción. */
export async function darDeAltaCentinela(
  fraccionamientoId: string,
  datos: DatosAltaCentinela,
): Promise<CentinelaDadoDeAlta> {
  const respuesta = await clienteCentinelasPendiente.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/centinelas',
    {
      params: { path: { fraccionamientoId } },
      body: {
        equipoId: datos.equipoId,
        nombre: datos.nombre.trim(),
        codigo: datos.codigo,
      },
    },
  )
  return esquemaCentinelaDadoDeAlta.parse(respuesta)
}

/** Da de baja un Centinela vigente y desenlaza su equipo del inventario (204 sin cuerpo). */
export async function darDeBajaCentinela(
  fraccionamientoId: string,
  centinelaId: string,
  datos: DatosBajaCentinela,
): Promise<void> {
  await clienteCentinelasPendiente.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/centinelas/{centinelaId}/baja',
    {
      params: { path: { fraccionamientoId, centinelaId } },
      body: { codigo: datos.codigo },
    },
  )
}
