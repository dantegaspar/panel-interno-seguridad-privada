import { apiClient } from '@/lib/api/client'

import {
  esquemaRespuestaReenvioEnlace,
  esquemaResultadoBusquedaResidente,
  type DatosBusquedaResidente,
  type DatosCierreSesionesResidente,
  type DatosCodigoSoporte,
  type RespuestaReenvioEnlace,
  type ResultadoBusquedaResidente,
} from '../types'

/** Busca la cuenta de un residente por teléfono dentro de un fraccionamiento (queda en la bitácora). */
export async function buscarResidente(datos: DatosBusquedaResidente): Promise<ResultadoBusquedaResidente> {
  const respuesta = await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/residentes/busqueda',
    {
      params: { path: { fraccionamientoId: datos.fraccionamientoId } },
      body: {
        telefono: `+52${datos.telefono.trim()}`,
        motivo: {
          clave: datos.clave,
          texto: datos.texto.trim(),
        },
      },
    },
  )
  return esquemaResultadoBusquedaResidente.parse(respuesta)
}

/** Cierra las sesiones de las aplicaciones de un residente (204 sin cuerpo). */
export async function cerrarSesionesResidente(
  fraccionamientoId: string,
  residenteId: string,
  datos: DatosCierreSesionesResidente,
): Promise<void> {
  await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/residentes/{residenteId}/cierre-sesiones',
    {
      params: { path: { fraccionamientoId, residenteId } },
      body: {
        codigo: datos.codigo,
        motivo: {
          clave: datos.clave,
          texto: datos.texto.trim(),
        },
      },
    },
  )
}

/** Restablece el doble factor de un administrador y cierra sus sesiones del panel (204 sin cuerpo). */
export async function restablecerDobleFactorAdministrador(
  fraccionamientoId: string,
  administradorId: string,
  datos: DatosCodigoSoporte,
): Promise<void> {
  await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/administradores/{administradorId}/doble-factor/restablecimiento',
    {
      params: { path: { fraccionamientoId, administradorId } },
      body: { codigo: datos.codigo },
    },
  )
}

/** Reenvía el enlace para definir o restablecer contraseña a un administrador (202). */
export async function reenviarEnlaceAdministrador(
  fraccionamientoId: string,
  administradorId: string,
  datos: DatosCodigoSoporte,
): Promise<RespuestaReenvioEnlace> {
  const respuesta = await apiClient.POST(
    '/empresa/fraccionamientos/{fraccionamientoId}/administradores/{administradorId}/enlace-contrasena',
    {
      params: { path: { fraccionamientoId, administradorId } },
      body: { codigo: datos.codigo },
    },
  )
  return esquemaRespuestaReenvioEnlace.parse(respuesta)
}
