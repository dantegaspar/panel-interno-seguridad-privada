import { NetworkError, type HttpRequest, type HttpResponse, type HttpTransport } from './http-transport'

/** Adaptador con `fetch` nativo; envía la cookie de sesión aunque la API esté en otro origen. */
export function createFetchTransport(): HttpTransport {
  return {
    async send(request: HttpRequest): Promise<HttpResponse> {
      try {
        const response = await fetch(request.url, {
          method: request.method,
          headers: request.headers,
          body: request.body,
          signal: request.signal,
          credentials: 'include',
        })
        const headers = Object.fromEntries(response.headers.entries())
        if (request.responseType === 'blob' && response.ok) {
          return { status: response.status, headers, body: '', blob: await response.blob() }
        }
        return { status: response.status, headers, body: await response.text() }
      } catch (error) {
        // La cancelación sale tal cual; lo demás es que la petición no llegó al servidor o se cortó a medias.
        throw request.signal?.aborted || isAbortError(error) ? error : new NetworkError({ cause: error })
      }
    },
  }
}

/** `fetch` rechaza con un `DOMException` llamado `AbortError` cuando se cancela con su `signal`. */
function isAbortError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError'
}
