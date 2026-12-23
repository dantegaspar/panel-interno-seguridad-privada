import { z } from 'zod'

import { esquemaRespuestaIngresar, esquemaSesion, type Credenciales } from '@/entities/sesion/types'
import { apiClient } from '@/lib/api/client'

const esquemaMensajeRespuesta = z.object({
  mensaje: z.string(),
})

/** Primer paso: correo y contraseña. Antes renueva la cookie CSRF que pide el backend. */
export async function ingresar(credenciales: Credenciales) {
  await apiClient.refreshCsrfToken()
  const respuesta = await apiClient.POST('/empresa/sesion/ingresar', { body: credenciales })
  return esquemaRespuestaIngresar.parse(respuesta)
}

/**
 * Segundo paso: el código del autenticador o uno de recuperación.
 *
 * El backend acepta los dos en el mismo endpoint. La sesión se valida con Zod antes de guardarla.
 *
 * @param codigo - Seis dígitos del autenticador, o un código de recuperación `xxxxx-xxxxx`.
 */
export async function verificarDobleFactor(codigo: string) {
  const respuesta = await apiClient.POST('/empresa/sesion/verificar', { body: { codigo } })
  return esquemaSesion.parse(respuesta)
}

/**
 * Pide el enlace para restablecer la contraseña.
 *
 * Renueva la cookie CSRF antes, porque quien olvidó su contraseña no pasó por el login.
 * El backend responde lo mismo exista o no el correo, para no revelar qué cuentas existen.
 */
export async function solicitarRestablecimientoContrasena(correo: string) {
  await apiClient.refreshCsrfToken()
  const respuesta = await apiClient.POST('/empresa/sesion/contrasena/olvido', { body: { correo } })
  return esquemaMensajeRespuesta.parse(respuesta)
}

/** Datos que pide el backend para definir la contraseña: los del enlace del correo y la contraseña nueva. */
export interface DatosDefinirContrasena {
  token: string
  correo: string
  contrasena: string
  contrasenaConfirmacion: string
}

/** Define o restablece la contraseña con el token del enlace. Renueva la cookie CSRF antes, igual que el olvido. */
export async function definirContrasena(datos: DatosDefinirContrasena) {
  await apiClient.refreshCsrfToken()
  await apiClient.POST('/empresa/sesion/contrasena/definir', { body: datos })
}
