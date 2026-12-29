import { apiClient } from '@/lib/api/client'

import {
  esquemaEquipo,
  esquemaListaEntregasLoteTags,
  esquemaListaEquipos,
  esquemaListaEstadoEquipo,
  esquemaListaLotesTags,
  esquemaListaMovimientos,
  esquemaListaReportesEquipo,
  esquemaLoteTags,
  esquemaRespuestaEntregaLoteTags,
  pesosACentavos,
  type CambiosEquipo,
  type DatosAltaEquipo,
  type DatosAltaLoteTags,
  type DatosAsignarEquipo,
  type DatosBajaEquipo,
  type DatosDevolverEquipo,
  type DatosEntregarTags,
  type DatosPerdidaEquipo,
  type DatosRepararEquipo,
  type Equipo,
  type FiltrosListaEquipos,
  type FraccionamientoAtencion,
  type ListaEntregasLoteTags,
  type ListaEquipos,
  type ListaEstadoEquipo,
  type ListaLotesTags,
  type ListaMovimientos,
  type ListaReportesEquipo,
  type LoteTags,
  type ReporteEquipo,
  type RespuestaEntregaLoteTags,
} from '../types'

export const POR_PAGINA_INVENTARIO = 20
export const POR_PAGINA_ATENCION = 50

function referenciaOpcional(valor: string): string | undefined {
  const limpio = valor.trim()
  return limpio ? limpio : undefined
}

/** Lista paginada del inventario de equipo con filtros del contrato. */
export async function listarEquipos(
  {
    pagina,
    porPagina = POR_PAGINA_INVENTARIO,
    tipo,
    estado,
    numeroSerie,
    fraccionamientoId,
    incluirVendidos,
  }: FiltrosListaEquipos,
  signal?: AbortSignal,
): Promise<ListaEquipos> {
  const serieLimpia = numeroSerie?.trim()
  const respuesta = await apiClient.GET('/empresa/equipos', {
    params: {
      query: {
        pagina,
        porPagina,
        ...(tipo ? { tipo } : {}),
        ...(estado ? { estado } : {}),
        ...(serieLimpia ? { numeroSerie: serieLimpia } : {}),
        ...(fraccionamientoId ? { fraccionamientoId } : {}),
        ...(incluirVendidos ? { incluirVendidos: true } : {}),
      },
    },
    signal,
  })
  return esquemaListaEquipos.parse(respuesta)
}

/** Ficha de un equipo con costo, estado y asignación vigente. */
export async function obtenerEquipo(equipoId: string, signal?: AbortSignal): Promise<Equipo> {
  const respuesta = await apiClient.GET('/empresa/equipos/{equipoId}', {
    params: { path: { equipoId } },
    signal,
  })
  return esquemaEquipo.parse(respuesta)
}

/** Da de alta un equipo nuevo en almacén (acción crítica). */
export async function darDeAltaEquipo(datos: DatosAltaEquipo): Promise<Equipo> {
  const costoEnCentavos = pesosACentavos(datos.costoPesos)
  if (costoEnCentavos === null) throw new Error('Costo inválido')
  const finGarantia = datos.finGarantia.trim()
  const respuesta = await apiClient.POST('/empresa/equipos', {
    body: {
      codigo: datos.codigo,
      tipo: datos.tipo,
      modelo: datos.modelo.trim(),
      numeroSerie: datos.numeroSerie.trim(),
      costoEnCentavos,
      ...(finGarantia ? { finGarantia } : {}),
    },
  })
  return esquemaEquipo.parse(respuesta)
}

/** Cambia solo los campos modificados de un equipo (acción crítica). */
export async function editarEquipo(equipoId: string, cambios: CambiosEquipo): Promise<Equipo> {
  const respuesta = await apiClient.PATCH('/empresa/equipos/{equipoId}', {
    params: { path: { equipoId } },
    body: {
      codigo: cambios.codigo,
      ...(cambios.modelo !== undefined ? { modelo: cambios.modelo } : {}),
      ...(cambios.numeroSerie !== undefined ? { numeroSerie: cambios.numeroSerie } : {}),
      ...(cambios.costoEnCentavos !== undefined ? { costoEnCentavos: cambios.costoEnCentavos } : {}),
      ...(cambios.finGarantia !== undefined ? { finGarantia: cambios.finGarantia } : {}),
    },
  })
  return esquemaEquipo.parse(respuesta)
}

/** Historial paginado de movimientos de un equipo. */
export async function listarMovimientosEquipo(
  equipoId: string,
  { pagina, porPagina = POR_PAGINA_INVENTARIO }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaMovimientos> {
  const respuesta = await apiClient.GET('/empresa/equipos/{equipoId}/movimientos', {
    params: {
      path: { equipoId },
      query: { pagina, porPagina },
    },
    signal,
  })
  return esquemaListaMovimientos.parse(respuesta)
}

/** Asigna un equipo a un fraccionamiento (acción crítica). */
export async function asignarEquipo(equipoId: string, datos: DatosAsignarEquipo): Promise<Equipo> {
  const respuesta = await apiClient.POST('/empresa/equipos/{equipoId}/asignacion', {
    params: { path: { equipoId } },
    body: {
      codigo: datos.codigo,
      fraccionamientoId: datos.fraccionamientoId,
      modalidad: datos.modalidad,
      fecha: datos.fecha.trim(),
      referenciaActa: datos.referenciaActa.trim(),
    },
  })
  return esquemaEquipo.parse(respuesta)
}

/** Registra la devolución de un equipo (acción crítica). */
export async function devolverEquipo(equipoId: string, datos: DatosDevolverEquipo): Promise<Equipo> {
  const referencia = referenciaOpcional(datos.referencia)
  const respuesta = await apiClient.POST('/empresa/equipos/{equipoId}/devolucion', {
    params: { path: { equipoId } },
    body: {
      codigo: datos.codigo,
      motivo: datos.motivo,
      ...(referencia ? { referencia } : {}),
    },
  })
  return esquemaEquipo.parse(respuesta)
}

/** Envía un equipo a reparación (acción crítica). */
export async function repararEquipo(equipoId: string, datos: DatosRepararEquipo): Promise<Equipo> {
  const referencia = referenciaOpcional(datos.referencia)
  const respuesta = await apiClient.POST('/empresa/equipos/{equipoId}/reparacion', {
    params: { path: { equipoId } },
    body: {
      codigo: datos.codigo,
      motivo: datos.motivo,
      ...(referencia ? { referencia } : {}),
    },
  })
  return esquemaEquipo.parse(respuesta)
}

/** Registra la pérdida o robo de un equipo (acción crítica). */
export async function registrarPerdidaEquipo(equipoId: string, datos: DatosPerdidaEquipo): Promise<Equipo> {
  const referencia = referenciaOpcional(datos.referencia)
  const respuesta = await apiClient.POST('/empresa/equipos/{equipoId}/perdida', {
    params: { path: { equipoId } },
    body: {
      codigo: datos.codigo,
      motivo: datos.motivo,
      ...(referencia ? { referencia } : {}),
    },
  })
  return esquemaEquipo.parse(respuesta)
}

/** Da de baja definitivamente un equipo (acción crítica). */
export async function darDeBajaEquipo(equipoId: string, datos: DatosBajaEquipo): Promise<Equipo> {
  const referencia = referenciaOpcional(datos.referencia)
  const respuesta = await apiClient.POST('/empresa/equipos/{equipoId}/baja', {
    params: { path: { equipoId } },
    body: {
      codigo: datos.codigo,
      motivo: datos.motivo,
      ...(referencia ? { referencia } : {}),
    },
  })
  return esquemaEquipo.parse(respuesta)
}

/** Lista paginada de lotes de tags. */
export async function listarLotesTags(
  { pagina, porPagina = POR_PAGINA_INVENTARIO }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaLotesTags> {
  const respuesta = await apiClient.GET('/empresa/lotes-tags', {
    params: { query: { pagina, porPagina } },
    signal,
  })
  return esquemaListaLotesTags.parse(respuesta)
}

/** Da de alta un lote de tags (acción crítica). */
export async function darDeAltaLoteTags(datos: DatosAltaLoteTags): Promise<LoteTags> {
  const respuesta = await apiClient.POST('/empresa/lotes-tags', {
    body: {
      codigo: datos.codigo,
      proveedor: datos.proveedor.trim(),
      tipoDeTag: datos.tipoDeTag.trim(),
      cantidad: Number(datos.cantidad.trim()),
    },
  })
  return esquemaLoteTags.parse(respuesta)
}

/** Lista paginada de entregas de un lote de tags. */
export async function listarEntregasLote(
  loteTagsId: string,
  { pagina, porPagina = POR_PAGINA_INVENTARIO }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaEntregasLoteTags> {
  const respuesta = await apiClient.GET('/empresa/lotes-tags/{loteTagsId}/entregas', {
    params: {
      path: { loteTagsId },
      query: { pagina, porPagina },
    },
    signal,
  })
  return esquemaListaEntregasLoteTags.parse(respuesta)
}

/** Entrega tags de un lote a un fraccionamiento (acción crítica). */
export async function entregarTags(
  loteTagsId: string,
  datos: DatosEntregarTags,
): Promise<RespuestaEntregaLoteTags> {
  const respuesta = await apiClient.POST('/empresa/lotes-tags/{loteTagsId}/entregas', {
    params: { path: { loteTagsId } },
    body: {
      codigo: datos.codigo,
      fraccionamientoId: datos.fraccionamientoId,
      cantidad: Number(datos.cantidad.trim()),
    },
  })
  return esquemaRespuestaEntregaLoteTags.parse(respuesta)
}

/** Estado del equipo por página de fraccionamientos revisados (límite de 10 consultas por minuto). */
export async function listarEstadoEquipo(
  { pagina, porPagina = POR_PAGINA_ATENCION }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaEstadoEquipo> {
  const respuesta = await apiClient.GET('/empresa/estado-equipo', {
    params: { query: { pagina, porPagina } },
    signal,
  })
  return esquemaListaEstadoEquipo.parse(respuesta)
}

/**
 * Recorre todas las páginas del estado del equipo (50 fraccionamientos revisados por página) y devuelve solo los
 * que tienen algo por atender. Cada página cuenta para el límite de 10 consultas por minuto del API.
 */
export async function listarTodoElEstadoEquipo(signal?: AbortSignal): Promise<FraccionamientoAtencion[]> {
  const conProblemas: FraccionamientoAtencion[] = []
  for (let pagina = 1; ; pagina += 1) {
    const respuesta = await listarEstadoEquipo({ pagina, porPagina: POR_PAGINA_ATENCION }, signal)
    conProblemas.push(...respuesta.fraccionamientos)
    if (pagina * respuesta.porPagina >= respuesta.total) return conProblemas
  }
}

/** Lista paginada de reportes de falla abiertos. */
export async function listarReportesEquipo(
  { pagina, porPagina = POR_PAGINA_INVENTARIO }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaReportesEquipo> {
  const respuesta = await apiClient.GET('/empresa/reportes-equipo', {
    params: { query: { pagina, porPagina } },
    signal,
  })
  return esquemaListaReportesEquipo.parse(respuesta)
}

/** Recorre todas las páginas de reportes de falla abiertos (tope de 50 por página). */
export async function listarTodosLosReportesEquipo(signal?: AbortSignal): Promise<ReporteEquipo[]> {
  const todos: ReporteEquipo[] = []
  for (let pagina = 1; ; pagina += 1) {
    const respuesta = await listarReportesEquipo({ pagina, porPagina: 50 }, signal)
    todos.push(...respuesta.reportes)
    if (respuesta.reportes.length === 0 || todos.length >= respuesta.total) return todos
  }
}

/**
 * Recorre todos los equipos de tipo Centinela asignados al fraccionamiento (incluidos los vendidos,
 * que el listado por fraccionamiento omite pero el alta de Centinela sí admite).
 */
export async function listarTodosLosEquiposCentinela(
  fraccionamientoId: string,
  signal?: AbortSignal,
): Promise<Equipo[]> {
  const todos: Equipo[] = []
  for (let pagina = 1; ; pagina += 1) {
    const respuesta = await listarEquipos(
      {
        pagina,
        porPagina: 50,
        tipo: 'centinela',
        fraccionamientoId,
        incluirVendidos: true,
      },
      signal,
    )
    todos.push(...respuesta.equipos)
    if (respuesta.equipos.length === 0 || todos.length >= respuesta.total) return todos
  }
}
