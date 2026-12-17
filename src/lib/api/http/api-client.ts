import { ApiError } from './api-error'
import type { ContractMethod, OperationOf, PathsWith, RequestArgs, ResponseOf } from './contract-types'
import type { HttpMethod, HttpRequest, HttpResponse, HttpTransport } from './http-transport'
import { parseProblem, parseRetryAfter, slugOf } from './problem'

export interface ApiClientConfig {
  /** Prefijo de todas las rutas, por ejemplo `/api/v1` o `https://api.ejemplo.mx/api/v1`. */
  baseUrl: string
  /** Adaptador de la biblioteca de red (fetch, axios, …). */
  transport: HttpTransport
  /** Título del error cuando la respuesta no es de la API (llega HTML en lugar de JSON). */
  invalidResponseTitle: () => string
  /**
   * URL que entrega la cookie CSRF (en el API, `GET /sesion/csrf`: 204 y cookie `XSRF-TOKEN`). Sin ella,
   * `refreshCsrfToken` no hace nada. El transporte es quien copia la cookie al encabezado `X-XSRF-TOKEN`.
   */
  csrfCookieUrl?: string
}

type GenericOptions = {
  params?: { path?: Record<string, unknown>; query?: Record<string, unknown> }
  body?: unknown
  signal?: AbortSignal
}

/** Un archivo que entrega el API (`download`), con el nombre que sugiere su `Content-Disposition`. */
export interface ApiFile {
  blob: Blob
  fileName: string | undefined
}

type ArgsOf<Paths, Path extends keyof Paths, Method extends ContractMethod> = RequestArgs<
  OperationOf<Paths, Path, Method>
>

/**
 * Cliente de la API tipado con el contrato OpenAPI y sin depender de ninguna biblioteca de red.
 *
 * - Arma la URL (ruta, parámetros y query), serializa el cuerpo y lee la respuesta JSON.
 * - Devuelve el recurso tal como lo responde la API: sin envoltura (contrato del API, Principio II).
 * - Convierte cualquier respuesta que no sea 2xx (o HTML inesperado) en `ApiError`, con el problema
 *   RFC 9457 si viene.
 *
 * No sabe nada de React: las entidades lo usan dentro de sus `queryFn` y `mutationFn`.
 */
export class ApiClient<Paths extends object> {
  private readonly config: ApiClientConfig

  constructor(config: ApiClientConfig) {
    this.config = config
  }

  /** Pide una cookie CSRF nueva: antes de iniciar sesión y antes de repetir ante `sesion-expirada`. */
  async refreshCsrfToken() {
    const { csrfCookieUrl, transport } = this.config
    if (!csrfCookieUrl) return
    const response = await transport.send({ method: 'GET', url: csrfCookieUrl, headers: {} })
    if (!isSuccess(response)) throw toApiError(response)
  }

  GET<Path extends PathsWith<Paths, 'get'>>(path: Path, ...[options]: ArgsOf<Paths, Path, 'get'>) {
    return this.request<ResponseOf<OperationOf<Paths, Path, 'get'>>>('GET', path, options)
  }

  POST<Path extends PathsWith<Paths, 'post'>>(path: Path, ...[options]: ArgsOf<Paths, Path, 'post'>) {
    return this.request<ResponseOf<OperationOf<Paths, Path, 'post'>>>('POST', path, options)
  }

  PUT<Path extends PathsWith<Paths, 'put'>>(path: Path, ...[options]: ArgsOf<Paths, Path, 'put'>) {
    return this.request<ResponseOf<OperationOf<Paths, Path, 'put'>>>('PUT', path, options)
  }

  PATCH<Path extends PathsWith<Paths, 'patch'>>(path: Path, ...[options]: ArgsOf<Paths, Path, 'patch'>) {
    return this.request<ResponseOf<OperationOf<Paths, Path, 'patch'>>>('PATCH', path, options)
  }

  DELETE<Path extends PathsWith<Paths, 'delete'>>(path: Path, ...[options]: ArgsOf<Paths, Path, 'delete'>) {
    return this.request<ResponseOf<OperationOf<Paths, Path, 'delete'>>>('DELETE', path, options)
  }

  /**
   * `GET` de una ruta que responde un archivo (PDF, imagen…) en lugar de JSON. Un error llega igual que en las
   * demás: como `ApiError` con su problema.
   */
  async download<Path extends PathsWith<Paths, 'get'>>(
    path: Path,
    ...[options]: ArgsOf<Paths, Path, 'get'>
  ): Promise<ApiFile> {
    const request = {
      ...this.buildRequest('GET', String(path), options ?? {}),
      responseType: 'blob' as const,
    }
    const response = await this.config.transport.send(request)
    if (!isSuccess(response)) throw toApiError(response)
    if (!response.blob) throw this.invalidResponseError(response.status)
    return { blob: response.blob, fileName: fileNameOf(response.headers['content-disposition']) }
  }

  private async request<T>(method: HttpMethod, path: PropertyKey, options: GenericOptions = {}): Promise<T> {
    const request = this.buildRequest(method, String(path), options)
    const response = await this.sendRenewingCsrf(request)
    if (isUnexpectedHtml(response)) throw this.invalidResponseError(response.status)
    if (!isSuccess(response)) throw toApiError(response)
    return parseJson(response) as T
  }

  /** La respuesta no es la que se esperaba del API (llegó HTML o no llegó el archivo). */
  private invalidResponseError(status: number) {
    return new ApiError(status, { type: 'about:blank', title: this.config.invalidResponseTitle(), status })
  }

  /**
   * Un 403 `sesion-expirada` en una petición que cambia datos se repite una sola vez, después de pedir un
   * token CSRF nuevo. Un 403 con otro `type` (como `prohibido`) no se repite: renovar el token no da permiso.
   * Sin `csrfCookieUrl` tampoco.
   *
   * La repetición llama al transporte directamente y no a este método: nunca hay una segunda repetición. El
   * transporte de axios vuelve a leer la cookie `XSRF-TOKEN` en cada petición al mismo origen, así que la
   * repetición lleva el token nuevo sin tocar las cabeceras. Si pedir el token falla, se lanza ese error.
   */
  private async sendRenewingCsrf(request: HttpRequest): Promise<HttpResponse> {
    const response = await this.config.transport.send(request)
    const shouldRetryWithNewToken =
      request.method !== 'GET' &&
      response.status === 403 &&
      Boolean(this.config.csrfCookieUrl) &&
      slugOf(parseProblem(response.body)) === 'sesion-expirada'
    if (!shouldRetryWithNewToken) return response
    await this.refreshCsrfToken()
    return this.config.transport.send(request)
  }

  private buildRequest(method: HttpMethod, path: string, options: GenericOptions): HttpRequest {
    const headers: Record<string, string> = { accept: 'application/json' }
    const body = serializeBody(options.body)
    if (typeof body === 'string') headers['content-type'] = 'application/json'

    return {
      method,
      url:
        this.config.baseUrl +
        interpolatePath(path, options.params?.path) +
        buildQueryString(options.params?.query),
      headers,
      body,
      signal: options.signal,
    }
  }
}

/**
 * JSON, salvo que el cuerpo traiga un archivo (`Blob`): esas operaciones el contrato las declara como
 * `multipart/form-data` y el cuerpo va como `FormData`, con un campo por propiedad.
 */
function serializeBody(body: unknown): string | FormData | undefined {
  if (body === undefined) return undefined
  if (!hasFile(body)) return JSON.stringify(body)
  const form = new FormData()
  for (const [name, value] of Object.entries(body)) {
    if (value instanceof Blob) form.append(name, value)
    else if (value !== undefined && value !== null) form.append(name, String(value))
  }
  return form
}

function hasFile(body: unknown): body is Record<string, unknown> {
  return (
    typeof body === 'object' && body !== null && Object.values(body).some((value) => value instanceof Blob)
  )
}

/** El nombre de `attachment; filename="comprobante.pdf"` (o su forma `filename*=UTF-8''…`). */
function fileNameOf(contentDisposition: string | undefined): string | undefined {
  if (!contentDisposition) return undefined
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition)?.[1]
  if (encoded) return decodeURIComponent(encoded)
  return /filename="?([^";]+)"?/i.exec(contentDisposition)?.[1]
}

/** Sustituye `{fraccionamientoId}` y los demás marcadores por sus valores, ya codificados para URL. */
function interpolatePath(path: string, params: Record<string, unknown> = {}) {
  return path.replace(/\{(\w+)\}/g, (_match, name: string) => encodeURIComponent(String(params[name])))
}

/** Query con arreglos repetidos (`?estado=a&estado=b`); omite los valores vacíos. */
function buildQueryString(query: Record<string, unknown> = {}) {
  const search = new URLSearchParams()
  for (const [name, value] of Object.entries(query)) {
    const values = Array.isArray(value) ? value : [value]
    for (const item of values) {
      if (item !== undefined && item !== null) search.append(name, String(item))
    }
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

function isSuccess(response: HttpResponse) {
  return response.status >= 200 && response.status < 300
}

/** La API siempre responde JSON; una página HTML con 2xx significa que la petición no llegó a la API. */
function isUnexpectedHtml(response: HttpResponse) {
  return isSuccess(response) && (response.headers['content-type'] ?? '').includes('text/html')
}

function parseJson(response: HttpResponse): unknown {
  return response.body ? JSON.parse(response.body) : undefined
}

/** El error de una respuesta que no es 2xx: su problema RFC 9457, si lo trae, y su `Retry-After`. */
function toApiError(response: HttpResponse): ApiError {
  return new ApiError(response.status, parseProblem(response.body), {
    retryAfterSeconds: parseRetryAfter(response.headers['retry-after']),
  })
}
