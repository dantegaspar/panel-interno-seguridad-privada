/**
 * Puerto del cliente HTTP: lo único que el panel necesita de una biblioteca de red.
 *
 * Cada biblioteca (fetch, axios, …) se conecta con un adaptador que implementa `HttpTransport`.
 * El resto del panel nunca importa la biblioteca directamente, así que cambiarla es cambiar el
 * adaptador que se pasa a `ApiClient`, sin tocar las entidades ni las pantallas.
 */

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/** Petición ya armada: URL completa (con ruta y query), cabeceras y cuerpo serializado. */
export interface HttpRequest {
  method: HttpMethod
  url: string
  headers: Record<string, string>
  /**
   * JSON ya serializado o, con un archivo, un `FormData`: entonces la petición no lleva `content-type` y la
   * biblioteca pone el de `multipart/form-data` con su separador.
   */
  body?: string | FormData
  /** `blob` para descargar un archivo: una respuesta 2xx lo trae en `blob`. */
  responseType?: 'blob'
  /** Cancela la petición; TanStack Query la pasa a cada `queryFn`. */
  signal?: AbortSignal
}

/**
 * Respuesta tal como llegó, sin interpretar. El adaptador no lanza por un 4xx ni un 5xx: decidir qué es un
 * error corresponde a `ApiClient`, igual para todas las bibliotecas. Sin red lanza `NetworkError`; la
 * cancelación (`AbortSignal`) sale tal cual.
 */
export interface HttpResponse {
  status: number
  /** Nombres en minúsculas. */
  headers: Record<string, string>
  /** El texto de la respuesta; en una descarga que salió bien, vacío (el archivo va en `blob`). */
  body: string
  /** El archivo de una descarga (`responseType: 'blob'`) con un 2xx. */
  blob?: Blob
}

/**
 * La petición no llegó al servidor (sin red, servidor apagado). La lanzan los adaptadores; la cancelación
 * no es esto. Su `message` es para quien depure: lo que lee la persona sale de `getErrorMessage`.
 */
export class NetworkError extends Error {
  constructor(options?: { cause?: unknown }) {
    super('No hay conexión con el servidor.', options)
    this.name = 'NetworkError'
  }
}

export interface HttpTransport {
  send(request: HttpRequest): Promise<HttpResponse>
}
