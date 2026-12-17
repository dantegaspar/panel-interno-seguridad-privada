import { http, HttpResponse, type RequestHandler } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, beforeEach } from 'vitest'

/**
 * El servidor de MSW de un archivo de pruebas: una petición sin manejador falla, y entre pruebas se quitan los
 * manejadores que cada una haya agregado.
 */
export function createMswServer(...handlers: RequestHandler[]) {
  const server = setupServer(...handlers)
  beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
  afterEach(() => server.resetHandlers())
  afterAll(() => server.close())
  return server
}

/**
 * Para las pruebas que exigen no salir a la red: un servidor de MSW que corta todas las peticiones y las anota en
 * orden, como «GET http://localhost:3000/api/v1/sesion».
 *
 * @returns La lista de peticiones, que se vacía antes de cada prueba.
 */
export function recordNetworkRequests() {
  const requests: string[] = []
  createMswServer(
    http.all('*', ({ request }) => {
      requests.push(`${request.method} ${request.url}`)
      return HttpResponse.error()
    }),
  )
  beforeEach(() => {
    requests.length = 0
  })
  return requests
}
