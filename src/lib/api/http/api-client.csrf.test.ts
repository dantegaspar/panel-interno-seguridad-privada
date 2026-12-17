import { http, HttpResponse, type HttpHandler } from 'msw'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'
import type { components, paths } from '@/types/api'

import { ApiClient } from './api-client'
import { createAxiosTransport } from './axios-transport'
import { NetworkError } from './http-transport'

const baseUrl = `${window.location.origin}/api/v1`
const csrfUrl = `${baseUrl}/sesion/csrf`
const server = createMswServer()
afterEach(() => {
  document.cookie = 'XSRF-TOKEN=; Max-Age=0; path=/'
})

/** Cada petición que llega al API, en orden: `POST /sesion/ingresar`, `GET /sesion/csrf`… */
let requests: string[]
beforeEach(() => {
  requests = []
})

function record(request: Request) {
  requests.push(`${request.method} ${new URL(request.url).pathname.replace('/api/v1', '')}`)
}

const expired = () => problemHttpResponse(403, 'sesion-expirada')
const ok = () => HttpResponse.json({ ok: true })
const noContent = () => new HttpResponse(null, { status: 204 })

/** La ruta del token CSRF: deja la cookie nueva y responde con `respond`. */
const csrfHandler = (respond: () => Response = noContent) =>
  http.get(csrfUrl, ({ request }) => {
    record(request)
    document.cookie = 'XSRF-TOKEN=token-nuevo; path=/'
    return respond()
  })

/** Responde la ruta, con cualquier método: la primera vez con `first` y las siguientes con `next`. */
function respondInSequence(path: string, first: () => Response, next = first): HttpHandler {
  let calls = 0
  return http.all(`${baseUrl}${path}`, ({ request }) => {
    record(request)
    calls += 1
    return calls === 1 ? first() : next()
  })
}

function createClient(options: { withCsrf?: boolean } = {}) {
  return new ApiClient<paths>({
    baseUrl,
    transport: createAxiosTransport(),
    invalidResponseTitle: () => 'Respuesta no válida',
    csrfCookieUrl: options.withCsrf === false ? undefined : csrfUrl,
  })
}

const PARAMS_F1 = { params: { path: { fraccionamientoId: 'f1' } } }
const CREDENCIALES = { correo: 'a@b.mx', contrasena: 'x' }
const PERIMETRO: components['schemas']['DefinirPerimetroDto'] = {
  perimetro: {
    type: 'Polygon',
    coordinates: [
      [
        [-98.2, 19.1],
        [-98.1, 19.1],
        [-98.1, 19.2],
        [-98.2, 19.1],
      ],
    ],
  },
}

/** Cada método que cambia datos, con una ruta del contrato que lo acepta. */
const MUTATIONS: [method: string, path: string, call: (client: ApiClient<paths>) => Promise<unknown>][] = [
  ['POST', '/sesion/ingresar', (client) => client.POST('/sesion/ingresar', { body: CREDENCIALES })],
  [
    'PUT',
    '/fraccionamientos/f1/perimetro',
    (client) =>
      client.PUT('/fraccionamientos/{fraccionamientoId}/perimetro', { ...PARAMS_F1, body: PERIMETRO }),
  ],
  [
    'PATCH',
    '/fraccionamientos/f1/configuracion',
    (client) =>
      client.PATCH('/fraccionamientos/{fraccionamientoId}/configuracion', {
        ...PARAMS_F1,
        body: { duracionPulsoMs: 500 },
      }),
  ],
  ['DELETE', '/sesion', (client) => client.DELETE('/sesion')],
]

describe('ApiClient: el token CSRF vencido', () => {
  it.each(MUTATIONS)(
    'un %s con 403 `sesion-expirada` pide un token nuevo y se repite una vez',
    async (method, path, call) => {
      server.use(respondInSequence(path, expired, ok), csrfHandler())

      await expect(call(createClient())).resolves.toEqual({ ok: true })

      expect(requests).toEqual([`${method} ${path}`, 'GET /sesion/csrf', `${method} ${path}`])
    },
  )

  it('la repetición lleva el token nuevo, el mismo tipo de contenido y el mismo cuerpo', async () => {
    const sent: { token: string | null; contentType: string | null; body: string }[] = []
    server.use(
      http.post(`${baseUrl}/sesion/ingresar`, async ({ request }) => {
        sent.push({
          token: request.headers.get('x-xsrf-token'),
          contentType: request.headers.get('content-type'),
          body: await request.text(),
        })
        return sent.length === 1 ? expired() : ok()
      }),
      csrfHandler(),
    )
    document.cookie = 'XSRF-TOKEN=token-viejo; path=/'

    await createClient().POST('/sesion/ingresar', { body: CREDENCIALES })

    const sameContent = { contentType: 'application/json', body: JSON.stringify(CREDENCIALES) }
    expect(sent).toEqual([
      { token: 'token-viejo', ...sameContent },
      { token: 'token-nuevo', ...sameContent },
    ])
  })

  it('un GET con 403 `sesion-expirada` no se repite', async () => {
    server.use(respondInSequence('/sesion', expired), csrfHandler())

    await expect(createClient().GET('/sesion')).rejects.toMatchObject({ status: 403 })

    expect(requests).toEqual(['GET /sesion'])
  })

  it('un 403 `prohibido` no pide token ni se repite: renovar el token no da permiso', async () => {
    server.use(
      respondInSequence('/sesion', () => problemHttpResponse(403, 'prohibido')),
      csrfHandler(),
    )

    await expect(createClient().DELETE('/sesion')).rejects.toMatchObject({ slug: 'prohibido' })

    expect(requests).toEqual(['DELETE /sesion'])
  })

  it('un 403 sin cuerpo no se repite', async () => {
    server.use(
      respondInSequence('/sesion', () => new HttpResponse(null, { status: 403 })),
      csrfHandler(),
    )

    await expect(createClient().DELETE('/sesion')).rejects.toMatchObject({ status: 403 })

    expect(requests).toEqual(['DELETE /sesion'])
  })

  it('un 401 no se repite, aunque su `type` sea `sesion-expirada`', async () => {
    server.use(
      respondInSequence('/sesion', () => problemHttpResponse(401, 'sesion-expirada')),
      csrfHandler(),
    )

    await expect(createClient().DELETE('/sesion')).rejects.toMatchObject({ status: 401 })

    expect(requests).toEqual(['DELETE /sesion'])
  })

  it('si la repetición vuelve a dar `sesion-expirada`, lanza ese segundo error y no insiste', async () => {
    server.use(
      respondInSequence('/sesion', expired, () =>
        problemHttpResponse(403, 'sesion-expirada', { title: 'Segundo rechazo' }),
      ),
      csrfHandler(),
    )

    await expect(createClient().DELETE('/sesion')).rejects.toMatchObject({ message: 'Segundo rechazo' })

    expect(requests).toEqual(['DELETE /sesion', 'GET /sesion/csrf', 'DELETE /sesion'])
  })

  it('si la sesión se cerró en otra pestaña, la repetición lanza el 401 `no-autenticado`', async () => {
    server.use(
      respondInSequence('/sesion', expired, () => problemHttpResponse(401, 'no-autenticado')),
      csrfHandler(),
    )

    await expect(createClient().DELETE('/sesion')).rejects.toMatchObject({
      status: 401,
      slug: 'no-autenticado',
    })

    expect(requests).toEqual(['DELETE /sesion', 'GET /sesion/csrf', 'DELETE /sesion'])
  })

  it('si el API falla al dar el token, lanza ese error y no repite', async () => {
    server.use(
      respondInSequence('/sesion', expired),
      csrfHandler(() => new HttpResponse(null, { status: 500 })),
    )

    await expect(createClient().DELETE('/sesion')).rejects.toMatchObject({ status: 500 })

    expect(requests).toEqual(['DELETE /sesion', 'GET /sesion/csrf'])
  })

  it('sin red al pedir el token, lanza el error de red y no repite', async () => {
    server.use(
      respondInSequence('/sesion', expired),
      csrfHandler(() => HttpResponse.error()),
    )

    await expect(createClient().DELETE('/sesion')).rejects.toBeInstanceOf(NetworkError)

    expect(requests).toEqual(['DELETE /sesion', 'GET /sesion/csrf'])
  })

  it('si se cancela mientras se pide el token, la petición no se repite', async () => {
    const controller = new AbortController()
    server.use(
      respondInSequence('/sesion', expired, ok),
      csrfHandler(() => {
        controller.abort()
        return noContent()
      }),
    )

    await expect(createClient().DELETE('/sesion', { signal: controller.signal })).rejects.toMatchObject({
      name: 'CanceledError',
    })

    expect(requests).toEqual(['DELETE /sesion', 'GET /sesion/csrf'])
  })

  it('sin URL del token CSRF configurada, no se repite', async () => {
    server.use(respondInSequence('/sesion', expired))

    await expect(createClient({ withCsrf: false }).DELETE('/sesion')).rejects.toMatchObject({ status: 403 })

    expect(requests).toEqual(['DELETE /sesion'])
  })
})
