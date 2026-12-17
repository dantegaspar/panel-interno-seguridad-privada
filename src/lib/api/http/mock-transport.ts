import type { RouteCriterion } from '../connected-routes'
import { type HttpMethod, type HttpRequest, type HttpResponse, type HttpTransport } from './http-transport'

/**
 * Datos de prueba para lo que el panel todavía no conecta con el API.
 *
 * El transporte envuelve al real. Lo que el panel ya conectó (`setRealBackendRoutes`) va siempre al API; lo
 * demás lo responde un manejador por ruta o, si ninguno coincide, el backend simulado. Sin backend simulado ni
 * criterio (las pruebas), todo lo que no tiene manejador sigue al transporte real.
 */

export interface MockRequest {
  method: HttpMethod
  /** Ruta sin el prefijo de la API ni la query, por ejemplo `/fraccionamientos/f1/zonas`. */
  path: string
  /** Valores de los marcadores `{nombre}` de la ruta del manejador, ya decodificados. */
  params: Record<string, string>
  query: URLSearchParams
  /** El JSON ya leído o, si la petición lleva un archivo, los campos de su `FormData`. */
  body: unknown
}

export interface MockResponse {
  status?: number
  body?: unknown
  /** El archivo de una descarga (`ApiClient.download`). */
  blob?: Blob
}

export interface MockContext {
  /** Envía la petición original al backend real. */
  forward: () => Promise<HttpResponse>
  /**
   * Pide otra ruta al backend real y devuelve su JSON tal cual (el API no envuelve las respuestas).
   * Lanza si el backend no responde 2xx. Sirve para mocks que completan datos reales.
   */
  fetchJson: (method: HttpMethod, path: string, body?: unknown) => Promise<unknown>
}

export interface MockHandler {
  method: HttpMethod
  /** Ruta con marcadores, igual que en el contrato: `/fraccionamientos/{fraccionamientoId}/zonas`. */
  path: string
  resolve: (request: MockRequest, context: MockContext) => MockResponse | Promise<MockResponse>
}

const handlers: MockHandler[] = []

/** Backend simulado (`src/mocks/demo`): responde lo no conectado que ningún manejador por ruta atiende. */
let simulatedBackend: HttpTransport | null = null

export function setSimulatedBackend(transport: HttpTransport | null) {
  simulatedBackend = transport
}

/** Las rutas que este criterio acepta van al API real, aunque tengan manejador o haya backend simulado. */
let esRutaReal: RouteCriterion | null = null

export function setRealBackendRoutes(criterio: RouteCriterion | null) {
  esRutaReal = criterio
}

/** Registra manejadores; los últimos registrados tienen prioridad. */
export function registerMockHandlers(nuevos: readonly MockHandler[]) {
  handlers.unshift(...nuevos)
}

/** Solo para pruebas. */
export function clearMockHandlers() {
  handlers.length = 0
}

interface MockTransportOptions {
  /** Prefijo de la API (el mismo `baseUrl` de `ApiClient`). */
  baseUrl: string
  /** Latencia simulada para que se vean los estados de carga. */
  delayMs?: number
}

export function createMockTransport(
  realTransport: HttpTransport,
  options: MockTransportOptions,
): HttpTransport {
  const apiPrefix = new URL(options.baseUrl, window.location.origin).pathname.replace(/\/$/, '')
  const pathOf = (url: URL) =>
    url.pathname.startsWith(apiPrefix) ? url.pathname.slice(apiPrefix.length) : url.pathname
  const real: HttpTransport = {
    send: (request) => {
      const path = pathOf(new URL(request.url, window.location.origin))
      const goesToApi = esRutaReal?.(request.method, path) ?? false
      return (simulatedBackend && !goesToApi ? simulatedBackend : realTransport).send(request)
    },
  }
  const delayMs = options.delayMs ?? 250

  async function fetchJson(method: HttpMethod, path: string, body?: unknown) {
    const response = await real.send({
      method,
      url: options.baseUrl + path,
      headers: {
        accept: 'application/json',
        ...(body === undefined ? {} : { 'content-type': 'application/json' }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    if (response.status < 200 || response.status >= 300) {
      throw new Error(`El backend respondió ${response.status} en ${method} ${path}`)
    }
    return response.body ? (JSON.parse(response.body) as unknown) : undefined
  }

  return {
    async send(request) {
      const url = new URL(request.url, window.location.origin)
      if (handlers.length === 0 || !url.pathname.startsWith(apiPrefix)) return real.send(request)

      const path = pathOf(url)
      // Lo conectado no se simula aunque conserve su manejador.
      if (esRutaReal?.(request.method, path)) return realTransport.send(request)
      const match = findMockHandler(handlers, request.method, path)
      if (!match) return real.send(request)

      const mockRequest: MockRequest = {
        method: request.method,
        path,
        params: match.params,
        query: url.searchParams,
        body: parseRequestBody(request.body),
      }
      await wait(delayMs, request.signal)
      try {
        const result = await match.handler.resolve(mockRequest, {
          forward: () => real.send(request),
          fetchJson,
        })
        return toMockHttpResponse(result)
      } catch (error) {
        return toHttpResponse(500, {
          type: 'about:blank',
          title: 'Error en el mock',
          status: 500,
          detail: error instanceof Error ? error.message : String(error),
        })
      }
    },
  }
}

/** Primer manejador de la lista que atiende el método y la ruta, con los valores de sus marcadores. */
export function findMockHandler(list: readonly MockHandler[], method: HttpMethod, path: string) {
  for (const handler of list) {
    if (handler.method !== method) continue
    const params = matchPath(handler.path, path)
    if (params) return { handler, params }
  }
  return null
}

function matchPath(pattern: string, path: string): Record<string, string> | null {
  const patternParts = pattern.split('/').filter(Boolean)
  const pathParts = path.split('/').filter(Boolean)
  if (patternParts.length !== pathParts.length) return null
  const params: Record<string, string> = {}
  for (const [index, part] of patternParts.entries()) {
    const value = decodeURIComponent(pathParts[index] ?? '')
    const placeholder = /^\{(\w+)\}$/.exec(part)
    if (placeholder?.[1]) params[placeholder[1]] = value
    else if (part !== value) return null
  }
  return params
}

/** Lo que recibe un manejador como cuerpo: el JSON leído o los campos del `FormData`. */
export function parseRequestBody(body: HttpRequest['body']): unknown {
  if (body instanceof FormData) return Object.fromEntries(body.entries())
  return body ? JSON.parse(body) : undefined
}

/** La respuesta de un manejador: 204 sin cuerpo, 200 con él, o el estado que indique; con su archivo, si lo trae. */
export function toMockHttpResponse(result: MockResponse): HttpResponse {
  const hasContent = result.body !== undefined || result.blob !== undefined
  const response = toHttpResponse(result.status ?? (hasContent ? 200 : 204), result.body)
  return result.blob ? { ...response, blob: result.blob } : response
}

export function toHttpResponse(status: number, body: unknown): HttpResponse {
  const isProblem = status >= 400
  return {
    status,
    headers: { 'content-type': isProblem ? 'application/problem+json' : 'application/json' },
    body: body === undefined ? '' : JSON.stringify(body),
  }
}

function wait(ms: number, signal?: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    if (ms <= 0) return resolve()
    const timer = setTimeout(resolve, ms)
    signal?.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })
}
