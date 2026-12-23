import { z } from 'zod'

import { i18n } from '@/lib/i18n'
import type { comun } from '@/lib/i18n/es-MX/comun'

import { ApiError } from './http/api-error'
import { NetworkError } from './http/http-transport'
import type { ProblemSlug } from './http/problem'

/** Los textos de `comun:errores.*` que se eligen por el `type` del problema, sin datos del error. */
type ErrorMessageKey = Exclude<
  keyof (typeof comun)['errores'],
  'sinConexion' | 'demasiadasSolicitudes' | `esperarMinutos_${string}`
>

/**
 * Texto propio del panel para cada `type`. El API ya habla de «usted» (desde su #73), pero el panel conserva
 * sus textos para no depender de la redacción de allá. `cuenta-bloqueada` y `demasiadas-solicitudes` dicen
 * cuánto esperar; los demás `type` que no están aquí (validación, conflicto, doble factor, inicio de sesión)
 * traen un `detail` propio que sí se muestra. El `type` comodín `error` del API no está en el catálogo: en un
 * 4xx su clase es `unrecognized` y se ve el texto genérico.
 */
const MESSAGE_BY_SLUG: Partial<Record<ProblemSlug, ErrorMessageKey>> = {
  'no-autenticado': 'sesionTerminada',
  'sesion-expirada': 'sesionExpirada',
  prohibido: 'sinPermiso',
  'papel-sin-permiso': 'sinPermiso',
  'no-encontrado': 'noEncontrado',
  'solicitud-invalida': 'solicitudInvalida',
  'metodo-no-permitido': 'solicitudInvalida',
  'demasiado-grande': 'demasiadoGrande',
  'error-interno': 'errorServidor',
  'no-disponible': 'servicioNoDisponible',
}

/** Estados con los que un proxy o balanceador avisa que el API no responde. */
const GATEWAY_STATUSES: readonly number[] = [502, 503, 504]

/** Qué clase de error es. Es la única regla: la usan getErrorMessage, EstadoError, el reparto por campo y los reintentos. */
export type ErrorKind =
  | 'network' // NetworkError: sin conexión
  | 'invalid-response' // no es lo esperado: no pasa su esquema (ZodError) o llegó una página con un 2xx
  | 'server' // ApiError 5xx, del API o de un intermediario
  | 'api' // ApiError 4xx con un `type` del catálogo
  | 'unrecognized' // ApiError 4xx sin `type` del catálogo: un intermediario o un `type` nuevo
  | 'unknown' // cualquier otra cosa

export function classifyError(error: unknown): ErrorKind {
  if (error instanceof NetworkError) return 'network'
  if (error instanceof z.ZodError) return 'invalid-response'
  if (error instanceof ApiError) return classifyApiError(error)
  return 'unknown'
}

function classifyApiError(error: ApiError): ErrorKind {
  if (error.status >= 500) return 'server'
  // `ApiClient` lanza un `ApiError` con un 2xx cuando donde iba el JSON llega HTML.
  if (error.status < 300) return 'invalid-response'
  return error.slug === 'desconocido' ? 'unrecognized' : 'api'
}

/** 404 `no-encontrado` del API. */
export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404 && error.slug === 'no-encontrado'
}

/** El texto de las clases que no dependen de lo que contestó el API. */
const MESSAGE_KEY_BY_KIND = {
  network: 'comun:errores.sinConexion',
  'invalid-response': 'comun:estados.respuestaNoValida',
} as const satisfies Partial<Record<ErrorKind, string>>

/**
 * El API negó la acción por permisos: problema con `type` `prohibido` o, en las rutas `/empresa`,
 * `papel-sin-permiso` (los dos llegan con 403). Se decide por el
 * `type`: `sesion-expirada`, también 403, no cuenta.
 */
export function isPermissionDenied(error: unknown): boolean {
  return error instanceof ApiError && (error.slug === 'prohibido' || error.slug === 'papel-sin-permiso')
}

/**
 * Mensaje para la persona. Nunca el `message` técnico de un error («Network Error» o el JSON de Zod) ni el
 * texto de quien no es el API.
 *
 * @param fallback - Texto cuando el error no trae uno propio; por omisión, el genérico del panel.
 */
export function getErrorMessage(
  error: unknown,
  fallback: string = i18n.t('comun:estados.errorGenerico'),
): string {
  const kind = classifyError(error)
  if (kind === 'unrecognized' || kind === 'unknown') return fallback
  if (kind === 'api' || kind === 'server') return getApiErrorMessage(error as ApiError, fallback)
  return i18n.t(MESSAGE_KEY_BY_KIND[kind])
}

/** El texto de un error de clase `api` o `server`. */
function getApiErrorMessage(error: ApiError, fallback: string): string {
  // Sin un `type` del catálogo aquí solo llega una falla 5xx.
  if (error.slug === 'desconocido') return getServerFailureMessage(error.status)
  if (error.slug === 'cuenta-bloqueada' || error.slug === 'demasiadas-solicitudes') {
    return getWaitMessage(error.retryAfterSeconds)
  }
  const key = MESSAGE_BY_SLUG[error.slug]
  if (key) return i18n.t(`comun:errores.${key}`)
  // `||` y no `??`: un `detail` vacío no gana sobre el `title`.
  return error.problem?.detail || error.problem?.title || fallback
}

/**
 * Una falla 5xx que no es del API (no trae un `type` suyo): lo que diga el cuerpo es de un proxy o de un
 * servidor ajeno y no se muestra. Las pasarelas sin respuesta dicen que no se pudo conectar.
 */
function getServerFailureMessage(status: number): string {
  return GATEWAY_STATUSES.includes(status)
    ? i18n.t('comun:errores.sinConexion')
    : i18n.t('comun:errores.errorServidor')
}

/** «Inténtelo de nuevo en N minutos» con la espera de `Retry-After`; sin ella, un aviso sin tiempo. */
function getWaitMessage(retryAfterSeconds: number | undefined): string {
  if (retryAfterSeconds === undefined) return i18n.t('comun:errores.demasiadasSolicitudes')
  return i18n.t('comun:errores.esperarMinutos', { count: Math.max(1, Math.ceil(retryAfterSeconds / 60)) })
}
