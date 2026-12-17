import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'
import { PROBLEM_HEADERS, problemHttpResponse } from '@/lib/testing/problems'
import type { paths } from '@/types/api'

import { classifyError } from '../errors'
import { ApiClient } from './api-client'
import { ApiError } from './api-error'
import { createAxiosTransport } from './axios-transport'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

const client = new ApiClient<paths>({
  baseUrl,
  transport: createAxiosTransport(),
  invalidResponseTitle: () => 'Respuesta no válida',
})

/** Lo que lanza `client.POST('/sesion/ingresar')`; las pruebas miran el `ApiError`, no la respuesta. */
async function errorDelIngreso() {
  return client
    .POST('/sesion/ingresar', { body: { correo: 'a@b.mx', contrasena: 'x' } })
    .catch((e: unknown) => e)
}

describe('ApiClient: errores del API', () => {
  it('un 422 trae su nombre corto y los errores por campo', async () => {
    server.use(
      http.post(`${baseUrl}/sesion/ingresar`, () =>
        problemHttpResponse(422, 'validacion', {
          title: 'Datos inválidos',
          errores: [{ campo: 'domicilio.codigoPostal', mensaje: 'Debe tener 5 dígitos' }],
        }),
      ),
    )

    const error = await errorDelIngreso()

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 422,
      slug: 'validacion',
      fieldErrors: [{ campo: 'domicilio.codigoPostal', mensaje: 'Debe tener 5 dígitos' }],
    })
  })

  it('un 429 con `Retry-After: 60` trae la espera en segundos', async () => {
    server.use(
      http.post(`${baseUrl}/sesion/ingresar`, () =>
        problemHttpResponse(
          429,
          'demasiadas-solicitudes',
          { title: 'Demasiadas solicitudes' },
          { 'retry-after': '60' },
        ),
      ),
    )

    const error = await errorDelIngreso()

    expect(error).toMatchObject({ status: 429, slug: 'demasiadas-solicitudes', retryAfterSeconds: 60 })
  })

  it('un 429 sin `Retry-After` no inventa la espera', async () => {
    server.use(
      http.post(`${baseUrl}/sesion/ingresar`, () =>
        problemHttpResponse(429, 'demasiadas-solicitudes', { title: 'Demasiadas solicitudes' }),
      ),
    )

    const error = await errorDelIngreso()

    expect(error).toMatchObject({ status: 429, slug: 'demasiadas-solicitudes' })
    expect((error as ApiError).retryAfterSeconds).toBeUndefined()
  })

  it('un 500 sin cuerpo es un ApiError sin problema', async () => {
    server.use(http.post(`${baseUrl}/sesion/ingresar`, () => new HttpResponse(null, { status: 500 })))

    const error = await errorDelIngreso()

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      status: 500,
      message: 'Error 500',
      slug: 'desconocido',
      problem: undefined,
      fieldErrors: [],
      retryAfterSeconds: undefined,
    })
  })

  it('el estado del ApiError sale de la respuesta HTTP, no del `status` del cuerpo', async () => {
    server.use(
      http.post(`${baseUrl}/sesion/ingresar`, () =>
        problemHttpResponse(409, 'conflicto', { title: 'Conflicto', status: 418 }),
      ),
    )

    const error = await errorDelIngreso()

    expect(error).toMatchObject({ status: 409, message: 'Conflicto', slug: 'conflicto' })
  })

  it('un 503 sin cuerpo con `Retry-After` conserva la espera aunque no haya problema', async () => {
    server.use(
      http.post(
        `${baseUrl}/sesion/ingresar`,
        () => new HttpResponse(null, { status: 503, headers: { 'retry-after': '30' } }),
      ),
    )

    const error = await errorDelIngreso()

    expect(error).toMatchObject({
      status: 503,
      slug: 'desconocido',
      problem: undefined,
      retryAfterSeconds: 30,
    })
  })

  it('un 502 con la página HTML de error de un proxy llega como ApiError sin problema', async () => {
    server.use(
      http.post(
        `${baseUrl}/sesion/ingresar`,
        () =>
          new HttpResponse('<html><body>502 Bad Gateway</body></html>', {
            status: 502,
            headers: { 'content-type': 'text/html' },
          }),
      ),
    )

    const error = await errorDelIngreso()

    expect(error).toMatchObject({ status: 502, slug: 'desconocido', problem: undefined })
  })

  it('si falla la petición del token CSRF, lanza el mismo ApiError con su espera', async () => {
    server.use(
      http.get(`${baseUrl}/sesion/csrf`, () =>
        problemHttpResponse(429, 'demasiadas-solicitudes', {}, { 'retry-after': '60' }),
      ),
    )
    const csrfClient = new ApiClient<paths>({
      baseUrl,
      transport: createAxiosTransport(),
      invalidResponseTitle: () => 'Respuesta no válida',
      csrfCookieUrl: `${baseUrl}/sesion/csrf`,
    })

    const error = await csrfClient.refreshCsrfToken().catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 429, slug: 'demasiadas-solicitudes', retryAfterSeconds: 60 })
  })

  it('un 502 `text/plain` sin cuerpo, como el del proxy de Vite con el API apagado, llega como ApiError', async () => {
    server.use(
      http.post(
        `${baseUrl}/sesion/ingresar`,
        () => new HttpResponse(null, { status: 502, headers: { 'content-type': 'text/plain' } }),
      ),
    )

    const error = await errorDelIngreso()

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 502, slug: 'desconocido', problem: undefined })
  })

  it('HTML con 2xx sigue siendo «respuesta no válida», con `about:blank`', async () => {
    server.use(
      http.get(
        `${baseUrl}/sesion`,
        () => new HttpResponse('<!doctype html>', { status: 200, headers: { 'content-type': 'text/html' } }),
      ),
    )

    const error = await client.GET('/sesion').catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(classifyError(error)).toBe('invalid-response')
    expect((error as ApiError).message).toBe('Respuesta no válida')
    expect((error as ApiError).problem).toEqual({
      type: 'about:blank',
      title: 'Respuesta no válida',
      status: 200,
    })
  })

  it('un cuerpo con forma inválida conserva el estado HTTP y no trae problema', async () => {
    server.use(
      http.post(`${baseUrl}/sesion/ingresar`, () =>
        HttpResponse.json(
          { type: 'about:blank', status: 'cuatrocientos' },
          { status: 400, headers: PROBLEM_HEADERS },
        ),
      ),
    )

    const error = await errorDelIngreso()

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 400, slug: 'desconocido', problem: undefined })
  })
})
