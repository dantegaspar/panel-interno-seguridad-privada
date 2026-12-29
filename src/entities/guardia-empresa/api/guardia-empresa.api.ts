import { apiClient } from '@/lib/api/client'

import {
  esquemaAsignacionConAvisos,
  esquemaAsignacionCreada,
  esquemaFichaGuardiaEmpresa,
  esquemaGuardiaEmpresaCambiado,
  esquemaGuardiaFraccionamiento,
  esquemaListaGuardiasEmpresa,
  esquemaListaGuardiasFraccionamiento,
  esquemaListaRetirosGuardia,
  esquemaRespuestaRestablecerPin,
  normalizarTelefonoGuardia,
  type AsignacionConAvisos,
  type AsignacionCreada,
  type CuerpoCambioGuardiaEmpresa,
  type DatosAltaGuardiaEmpresa,
  type DatosBajaGuardiaEmpresa,
  type DatosCrearAsignacionGuardia,
  type DatosEditarGuardiaEmpresa,
  type DatosEnlazarGuardia,
  type DatosRestablecerPin,
  type DatosTerminarAsignacionGuardia,
  type FichaGuardiaEmpresa,
  type FiltrosPlantillaGuardias,
  type GuardiaEmpresaCambiado,
  type GuardiaFraccionamiento,
  type ListaGuardiasEmpresa,
  type ListaGuardiasFraccionamiento,
  type ListaRetirosGuardia,
  type RespuestaRestablecerPin,
} from '../types'

export const POR_PAGINA_GUARDIAS = 20

/** Lista paginada de la plantilla de guardias de la empresa con filtros opcionales. */
export async function listarGuardiasEmpresa(
  filtros: FiltrosPlantillaGuardias,
  signal?: AbortSignal,
): Promise<ListaGuardiasEmpresa> {
  const numeroEmpleado = filtros.numeroEmpleado?.trim()
  const respuesta = await apiClient.GET('/empresa/guardias', {
    params: {
      query: {
        pagina: filtros.pagina ?? 1,
        porPagina: filtros.porPagina ?? POR_PAGINA_GUARDIAS,
        ...(filtros.estado ? { estado: filtros.estado } : {}),
        ...(filtros.fraccionamientoId ? { fraccionamientoId: filtros.fraccionamientoId } : {}),
        ...(numeroEmpleado ? { numeroEmpleado } : {}),
      },
    },
    signal,
  })
  return esquemaListaGuardiasEmpresa.parse(respuesta)
}

/** Da de alta un guardia en la plantilla de la empresa sin generar PIN todavía. */
export async function darDeAltaGuardiaEmpresa(datos: DatosAltaGuardiaEmpresa): Promise<FichaGuardiaEmpresa> {
  const fechaAceptacionRegistro = datos.fechaAceptacionRegistro.trim()
  const respuesta = await apiClient.POST('/empresa/guardias', {
    body: {
      codigo: datos.codigo,
      numeroEmpleado: datos.numeroEmpleado.trim(),
      nombre: datos.nombre.trim(),
      telefono: normalizarTelefonoGuardia(datos.telefono),
      fechaAltaLaboral: datos.fechaAltaLaboral.trim(),
      curp: datos.curp.trim().toUpperCase(),
      puesto: datos.puesto.trim(),
      ...(fechaAceptacionRegistro ? { fechaAceptacionRegistro } : {}),
    },
  })
  return esquemaFichaGuardiaEmpresa.parse(respuesta)
}

/** Consulta la ficha de un guardia de la plantilla (la CURP siempre viene oculta). */
export async function obtenerFichaGuardiaEmpresa(
  guardiaEmpresaId: string,
  signal?: AbortSignal,
): Promise<FichaGuardiaEmpresa> {
  const respuesta = await apiClient.GET('/empresa/guardias/{guardiaEmpresaId}', {
    params: { path: { guardiaEmpresaId } },
    signal,
  })
  return esquemaFichaGuardiaEmpresa.parse(respuesta)
}

/**
 * Construye el cuerpo mínimo de PATCH para un guardia de la plantilla. Nunca envía la CURP oculta ni
 * campos vacíos; si el guardia tiene cuenta, omite nombre y teléfono porque se cambian en ella.
 */
export function construirCambioGuardiaEmpresa(
  actual: FichaGuardiaEmpresa,
  datos: DatosEditarGuardiaEmpresa,
): Omit<CuerpoCambioGuardiaEmpresa, 'codigo'> | null {
  const cambio: Omit<CuerpoCambioGuardiaEmpresa, 'codigo'> = {}
  if (!actual.tieneCuenta) {
    const nombre = datos.nombre.trim()
    const telefono = normalizarTelefonoGuardia(datos.telefono)
    if (nombre && nombre !== actual.nombre) cambio.nombre = nombre
    if (telefono && telefono !== actual.telefono) cambio.telefono = telefono
  }
  const fechaAltaLaboral = datos.fechaAltaLaboral.trim()
  if (fechaAltaLaboral !== actual.fechaAltaLaboral) cambio.fechaAltaLaboral = fechaAltaLaboral
  const puesto = datos.puesto.trim()
  if (puesto !== actual.puesto) cambio.puesto = puesto
  const curp = datos.curp.trim().toUpperCase()
  if (curp) cambio.curp = curp
  const fechaAceptacionRegistro = datos.fechaAceptacionRegistro.trim()
  if (fechaAceptacionRegistro && fechaAceptacionRegistro !== actual.fechaAceptacionRegistro) {
    cambio.fechaAceptacionRegistro = fechaAceptacionRegistro
  }
  return Object.keys(cambio).length > 0 ? cambio : null
}

/** Actualiza los datos modificados de un guardia de la plantilla y devuelve fraccionamientos pendientes si hay. */
export async function actualizarGuardiaEmpresa(
  guardiaEmpresaId: string,
  cuerpo: CuerpoCambioGuardiaEmpresa,
): Promise<GuardiaEmpresaCambiado> {
  const respuesta = await apiClient.PATCH('/empresa/guardias/{guardiaEmpresaId}', {
    params: { path: { guardiaEmpresaId } },
    body: cuerpo,
  })
  return esquemaGuardiaEmpresaCambiado.parse(respuesta)
}

/** Da de baja a un guardia en la empresa; si falta algún fraccionamiento, lo devuelve en `fraccionamientosPendientes`. */
export async function darDeBajaGuardiaEmpresa(
  guardiaEmpresaId: string,
  datos: DatosBajaGuardiaEmpresa,
): Promise<GuardiaEmpresaCambiado> {
  const respuesta = await apiClient.POST('/empresa/guardias/{guardiaEmpresaId}/baja', {
    params: { path: { guardiaEmpresaId } },
    body: { codigo: datos.codigo },
  })
  return esquemaGuardiaEmpresaCambiado.parse(respuesta)
}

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
