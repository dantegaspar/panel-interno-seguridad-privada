import { esquemaRespuestaIngresar, esquemaSesion, type Credenciales } from '@/entities/sesion/types'
import { apiClient } from '@/lib/api/client'

/** Primer paso: correo y contraseña. Antes renueva la cookie CSRF que pide el backend. */
export async function ingresar(credenciales: Credenciales) {
  await apiClient.refreshCsrfToken()
  const respuesta = await apiClient.POST('/empresa/sesion/ingresar', { body: credenciales })
  return esquemaRespuestaIngresar.parse(respuesta)
}

/** Segundo paso: el código del autenticador. La sesión se valida con Zod antes de guardarla. */
export async function verificarDobleFactor(codigo: string) {
  const respuesta = await apiClient.POST('/empresa/sesion/verificar', { body: { codigo } })
  return esquemaSesion.parse(respuesta)
}
