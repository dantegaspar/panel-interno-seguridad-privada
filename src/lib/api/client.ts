import { i18n } from '@/lib/i18n'

import type { paths as ApiPaths } from '@/types/api'
import type { components, paths as ProposedPaths } from '@/types/schema'

import { ApiClient, type ApiClientConfig } from './http/api-client'
import { createAxiosTransport } from './http/axios-transport'
import { createMockTransport } from './http/mock-transport'

export { ApiError } from './http/api-error'

export type Paginado<T> = components['schemas']['Paginado'] & { datos: T[] }

/** Vacío en desarrollo: las peticiones van al mismo origen y el proxy de Vite las reenvía. */
const apiOrigin = import.meta.env.VITE_API_URL ?? ''
/** La base de las rutas del API; también la usa el flujo de avisos en vivo, que abre el navegador sin pasar por el transporte. */
export const apiBaseUrl = `${apiOrigin}/api/v1`

/**
 * Lo que comparten los dos clientes: la URL base, un solo transporte, el título de la respuesta no válida y
 * el CSRF. Para cambiar de biblioteca de red se sustituye el adaptador que envuelve `createMockTransport`; el
 * nuevo debe poner también el encabezado CSRF, algo que `createFetchTransport()` todavía no hace.
 */
const clientConfig: ApiClientConfig = {
  baseUrl: apiBaseUrl,
  // Lo que el panel ya conectó (`src/lib/api/connected-routes.ts`) va al API; lo demás lo responden los datos
  // de prueba de `src/mocks` (`registerMocks`).
  transport: createMockTransport(createAxiosTransport({ csrfCookieName: 'XSRF-TOKEN-EMPRESA' }), {
    baseUrl: apiBaseUrl,
  }),
  invalidResponseTitle: () => i18n.t('comun:estados.respuestaNoValida'),
  // El API exige CSRF en las peticiones que cambian datos: `GET /empresa/sesion/csrf` deja la cookie
  // XSRF-TOKEN-EMPRESA, propia del sistema interno para no chocar con la de panel-admin, y
  // axios la copia al encabezado X-XSRF-TOKEN solo en peticiones al mismo origen (de ahí el proxy); con
  // fetch habría que hacerlo en su adaptador.
  csrfCookieUrl: `${apiBaseUrl}/empresa/sesion/csrf`,
}

/**
 * Cliente tipado con el contrato del API (`contracts/api/openapi.json`), para las rutas que el API publica.
 * Cada entidad pasa a él en la fase que migra su pantalla.
 */
export const apiClient = new ApiClient<ApiPaths>(clientConfig)

/**
 * Cliente tipado con el contrato propuesto por el panel (`contracts/openapi.yaml`). Su destino son las rutas
 * que el API todavía no publica; las entidades sin migrar lo usan también para rutas que el API ya publica.
 */
export const proposedApiClient = new ApiClient<ProposedPaths>(clientConfig)

export { isRouteSimulated } from './connected-routes'
export { getErrorMessage, isPermissionDenied } from './errors'
