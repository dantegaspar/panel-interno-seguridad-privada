import axios, { type AxiosError } from 'axios'

import { NetworkError, type HttpRequest, type HttpResponse, type HttpTransport } from './http-transport'

/**
 * Adaptador con axios. Se le quitan sus comportamientos propios para que se comporte igual que
 * `fetch`: no lanza por estado HTTP y no interpreta el cuerpo (eso lo hace `ApiClient`).
 */
export function createAxiosTransport({ csrfCookieName }: { csrfCookieName?: string } = {}): HttpTransport {
  const instance = axios.create({
    // Sin nombre propio, axios lee la cookie `XSRF-TOKEN`.
    ...(csrfCookieName ? { xsrfCookieName: csrfCookieName } : {}),
    withCredentials: true,
    validateStatus: () => true,
    responseType: 'text',
    transformResponse: [(body: string) => body],
  })

  return {
    async send(request: HttpRequest): Promise<HttpResponse> {
      try {
        const response = await instance.request<string | Blob>({
          method: request.method,
          url: request.url,
          headers: request.headers,
          data: request.body,
          signal: request.signal,
          // Una descarga llega como `Blob`; lo demás, como texto.
          ...(request.responseType === 'blob' ? { responseType: 'blob' } : {}),
        })
        const headers = toLowerCaseHeaders(response.headers)
        if (response.data instanceof Blob)
          return await toDownloadResponse(response.status, headers, response.data)
        return { status: response.status, headers, body: response.data ?? '' }
      } catch (error) {
        throw toTransportError(error)
      }
    },
  }
}

/** Con un 2xx el archivo va en `blob`; con un error, su cuerpo se lee como texto para leer el problema. */
async function toDownloadResponse(status: number, headers: Record<string, string>, data: Blob) {
  const isSuccess = status >= 200 && status < 300
  return isSuccess ? { status, headers, body: '', blob: data } : { status, headers, body: await data.text() }
}

/**
 * Sin respuesta, la petición no llegó al servidor (`ERR_NETWORK`). La cancelación y cualquier
 * otro error salen tal cual: no son un problema de conexión.
 */
function toTransportError(error: unknown): unknown {
  if (axios.isCancel(error)) return error
  if (axios.isAxiosError(error) && !error.response) return new NetworkError({ cause: toDebugCause(error) })
  return error
}

/**
 * El `AxiosError` entero trae la petición (`config.data` con contraseñas o códigos, las cabeceras con el token
 * CSRF): a la causa solo pasa lo útil para depurar.
 */
function toDebugCause(error: AxiosError): Error {
  return Object.assign(new Error(error.message), { code: error.code })
}

function toLowerCaseHeaders(headers: object): Record<string, string> {
  const result: Record<string, string> = {}
  for (const [name, value] of Object.entries(headers)) {
    if (value !== undefined && value !== null) result[name.toLowerCase()] = String(value)
  }
  return result
}
