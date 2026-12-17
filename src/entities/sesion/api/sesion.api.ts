import { ApiError, proposedApiClient } from '@/lib/api/client'

import { esquemaSesion, type Sesion } from '../types'

/**
 * La sesión del personal, validada con Zod. Un 401 no es un error: significa que nadie ha entrado y resuelve a
 * `null`. Cualquier otro error se propaga.
 */
export async function obtenerSesion(signal?: AbortSignal): Promise<Sesion | null> {
  try {
    const respuesta = await proposedApiClient.GET('/empresa/sesion', { signal })
    return esquemaSesion.parse(respuesta)
  } catch (error) {
    if (error instanceof ApiError && error.isUnauthorized) return null
    throw error
  }
}

/** Cierra la sesión en el backend; la cookie deja de servir. */
export async function cerrarSesion() {
  await proposedApiClient.DELETE('/empresa/sesion')
}
