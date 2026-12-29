import { apiClient } from '@/lib/api/client'
import type { ApiClient } from '@/lib/api/http/api-client'

import {
  esquemaFichaFraccionamiento,
  esquemaListaEquiposFraccionamiento,
  esquemaListaFraccionamientos,
  esquemaRespuestaAltaAdministrador,
  type DatosAltaAdministrador,
  type DatosBajaAdministrador,
  type DatosCambioContrato,
  type DatosCodigoFraccionamiento,
  type DatosDesconectarEquipo,
  type DatosPermiteGuardiasPropios,
  type EquipoFraccionamiento,
  type EquipoPorRecuperar,
  type FichaFraccionamiento,
  type FraccionamientoResumen,
  type ListaEquiposFraccionamiento,
  type ListaFraccionamientos,
  type RespuestaAltaAdministrador,
} from '../types'

/**
 * Contrato local temporal para PATCH /empresa/fraccionamientos/{fraccionamientoId}
 * mientras se actualizan contracts/api/openapi.json y src/types/api.d.ts.
 */
interface RutasFraccionamientoPendientes {
  '/empresa/fraccionamientos/{fraccionamientoId}': {
    patch: {
      parameters: {
        path: { fraccionamientoId: string }
      }
      requestBody: {
        content: {
          'application/json': {
            codigo: string
            permiteGuardiasPropios: boolean
          }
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

const clienteFraccionamientoPendiente = apiClient as unknown as ApiClient<RutasFraccionamientoPendientes>

export const POR_PAGINA_FRACCIONAMIENTOS = 20
export const POR_PAGINA_EQUIPOS_FRACCIONAMIENTO = 20

/** Lista paginada de fraccionamientos de la empresa, validada con Zod. */
export async function listarFraccionamientos(
  { pagina, porPagina = POR_PAGINA_FRACCIONAMIENTOS }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaFraccionamientos> {
  const respuesta = await apiClient.GET('/empresa/fraccionamientos', {
    params: { query: { pagina, porPagina } },
    signal,
  })
  return esquemaListaFraccionamientos.parse(respuesta)
}

/** Recorre todas las páginas de la lista, con el tope de 50 por página del API. */
export async function listarTodosLosFraccionamientos(
  signal?: AbortSignal,
): Promise<FraccionamientoResumen[]> {
  const todos: FraccionamientoResumen[] = []
  for (let pagina = 1; ; pagina += 1) {
    const respuesta = await listarFraccionamientos({ pagina, porPagina: 50 }, signal)
    todos.push(...respuesta.fraccionamientos)
    if (respuesta.fraccionamientos.length === 0 || todos.length >= respuesta.total) return todos
  }
}

/** Ficha de un fraccionamiento con domicilio, cliente y administradores vigentes. */
export async function obtenerFichaFraccionamiento(
  fraccionamientoId: string,
  signal?: AbortSignal,
): Promise<FichaFraccionamiento> {
  const respuesta = await apiClient.GET('/empresa/fraccionamientos/{fraccionamientoId}', {
    params: { path: { fraccionamientoId } },
    signal,
  })
  return esquemaFichaFraccionamiento.parse(respuesta)
}

/** Da de alta al primer administrador de un fraccionamiento sin administración vigente. */
export async function darDeAltaAdministrador(
  fraccionamientoId: string,
  datos: DatosAltaAdministrador,
): Promise<RespuestaAltaAdministrador> {
  const respuesta = await apiClient.POST('/empresa/fraccionamientos/{fraccionamientoId}/administradores', {
    params: { path: { fraccionamientoId } },
    body: {
      codigo: datos.codigo,
      nombre: datos.nombre.trim(),
      correo: datos.correo.trim(),
      telefono: `+52${datos.telefono.trim()}`,
      puedeGestionarListaRestringida: datos.puedeGestionarListaRestringida,
    },
  })
  return esquemaRespuestaAltaAdministrador.parse(respuesta)
}

/** Da de baja a un administrador vigente de un fraccionamiento (204 sin cuerpo). */
export async function darDeBajaAdministrador(
  fraccionamientoId: string,
  administradorId: string,
  datos: DatosBajaAdministrador,
): Promise<void> {
  await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/administradores/{administradorId}/baja',
    {
      params: { path: { fraccionamientoId, administradorId } },
      body: {
        codigo: datos.codigo,
        motivo: { clave: datos.clave, texto: datos.texto.trim() },
      },
    },
  )
}

/** Da de baja un fraccionamiento (204 sin cuerpo). */
export async function darDeBajaFraccionamiento(
  fraccionamientoId: string,
  datos: DatosCodigoFraccionamiento,
): Promise<void> {
  await apiClient.POST('/empresa/fraccionamientos/{fraccionamientoId}/baja', {
    params: { path: { fraccionamientoId } },
    body: { codigo: datos.codigo },
  })
}

/** Reactiva un fraccionamiento dado de baja (204 sin cuerpo). */
export async function reactivarFraccionamiento(
  fraccionamientoId: string,
  datos: DatosCodigoFraccionamiento,
): Promise<void> {
  await apiClient.POST('/empresa/fraccionamientos/{fraccionamientoId}/reactivacion', {
    params: { path: { fraccionamientoId } },
    body: { codigo: datos.codigo },
  })
}

/** Pasa un fraccionamiento a otro contrato vigente (o le asigna el primero si no tenía cliente). */
export async function cambiarContratoFraccionamiento(
  fraccionamientoId: string,
  datos: DatosCambioContrato,
): Promise<FichaFraccionamiento> {
  const respuesta = await apiClient.POST('/empresa/fraccionamientos/{fraccionamientoId}/cambio-contrato', {
    params: { path: { fraccionamientoId } },
    body: {
      codigo: datos.codigo,
      contratoId: datos.contratoId,
    },
  })
  return esquemaFichaFraccionamiento.parse(respuesta)
}

/** Cambia si el fraccionamiento puede dar de alta y editar sus propios guardias (acción crítica). */
export async function actualizarPermiteGuardiasPropios(
  fraccionamientoId: string,
  datos: DatosPermiteGuardiasPropios,
): Promise<FichaFraccionamiento> {
  const respuesta = await clienteFraccionamientoPendiente.PATCH(
    '/empresa/fraccionamientos/{fraccionamientoId}',
    {
      params: { path: { fraccionamientoId } },
      body: {
        codigo: datos.codigo,
        permiteGuardiasPropios: datos.permiteGuardiasPropios,
      },
    },
  )
  return esquemaFichaFraccionamiento.parse(respuesta)
}

/** Lista paginada del equipo de la empresa asignado a un fraccionamiento, validada con Zod. */
export async function listarEquiposFraccionamiento(
  fraccionamientoId: string,
  { pagina, porPagina = POR_PAGINA_EQUIPOS_FRACCIONAMIENTO }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaEquiposFraccionamiento> {
  const respuesta = await apiClient.GET('/empresa/fraccionamientos/{fraccionamientoId}/equipos', {
    params: { path: { fraccionamientoId }, query: { pagina, porPagina } },
    signal,
  })
  return esquemaListaEquiposFraccionamiento.parse(respuesta)
}

/** Recorre todas las páginas del equipo asignado al fraccionamiento (tope de 50 por página). */
export async function listarTodosLosEquiposFraccionamiento(
  fraccionamientoId: string,
  signal?: AbortSignal,
): Promise<EquipoFraccionamiento[]> {
  const todos: EquipoFraccionamiento[] = []
  for (let pagina = 1; ; pagina += 1) {
    const respuesta = await listarEquiposFraccionamiento(fraccionamientoId, { pagina, porPagina: 50 }, signal)
    todos.push(...respuesta.equipos)
    if (respuesta.equipos.length === 0 || todos.length >= respuesta.total) return todos
  }
}

/** El equipo por recuperar de todos los fraccionamientos de un cliente dado de baja. */
export async function listarEquipoPorRecuperarDelCliente(
  clienteId: string,
  signal?: AbortSignal,
): Promise<EquipoPorRecuperar[]> {
  const fraccionamientos = await listarTodosLosFraccionamientos(signal)
  const equipoPorFraccionamiento = await Promise.all(
    fraccionamientos
      .filter(({ cliente }) => cliente?.clienteId === clienteId)
      .map(async ({ id, nombre }) => {
        const equipos = await listarTodosLosEquiposFraccionamiento(id, signal)
        return equipos
          .filter(({ estaPorRecuperar }) => estaPorRecuperar)
          .map((equipo) => ({ ...equipo, fraccionamiento: nombre }))
      }),
  )
  return equipoPorFraccionamiento.flat()
}

/** Desconecta un equipo en un fraccionamiento dado de baja (204 sin cuerpo). */
export async function desconectarEquipoFraccionamiento(
  fraccionamientoId: string,
  equipoId: string,
  datos: DatosDesconectarEquipo,
): Promise<void> {
  const tabletId = datos.tabletId?.trim()
  await apiClient.POST('/empresa/fraccionamientos/{fraccionamientoId}/equipos/{equipoId}/desconexion', {
    params: { path: { fraccionamientoId, equipoId } },
    body: tabletId ? { codigo: datos.codigo, tabletId } : { codigo: datos.codigo },
  })
}
