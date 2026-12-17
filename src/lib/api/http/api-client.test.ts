import { http, HttpResponse } from 'msw'
import { setupServer } from 'msw/node'
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest'

import type { paths } from '@/types/api'

import { ApiClient } from './api-client'
import { ApiError } from './api-error'
import type { HttpResponse as TransportResponse, HttpTransport } from './http-transport'
import { createAxiosTransport } from './axios-transport'
import { createFetchTransport } from './fetch-transport'

const baseUrl = `${window.location.origin}/api/v1`
const server = setupServer()
beforeAll(() => server.listen({ onUnhandledRequest: 'error' }))
afterEach(() => server.resetHandlers())
afterAll(() => server.close())

function createClient(transport: HttpTransport) {
  return new ApiClient<paths>({ baseUrl, transport, invalidResponseTitle: () => 'Respuesta no válida' })
}

// Los dos adaptadores deben comportarse igual: el resto del panel no sabe cuál se usa.
describe.each([
  ['fetch', createFetchTransport],
  ['axios', createAxiosTransport],
])('ApiClient con transporte %s', (_name, createTransport) => {
  const client = createClient(createTransport())

  it('arma la URL con parámetros de ruta y query, y lee el JSON', async () => {
    let receivedUrl = ''
    server.use(
      http.get(`${baseUrl}/fraccionamientos/:id/viviendas`, ({ request }) => {
        receivedUrl = request.url
        return HttpResponse.json({ datos: [], pagina: 2, porPagina: 20, total: 0 })
      }),
    )

    const response = await client.GET('/fraccionamientos/{fraccionamientoId}/viviendas', {
      params: { path: { fraccionamientoId: 'frac 1' }, query: { pagina: 2, busqueda: undefined } },
    })

    expect(receivedUrl).toBe(`${baseUrl}/fraccionamientos/frac%201/viviendas?pagina=2`)
    expect(response).toEqual({ datos: [], pagina: 2, porPagina: 20, total: 0 })
  })

  it('envía el cuerpo como JSON', async () => {
    let receivedBody: unknown
    server.use(
      http.post(`${baseUrl}/sesion/ingresar`, async ({ request }) => {
        receivedBody = await request.json()
        return HttpResponse.json({ requiereDobleFactor: true })
      }),
    )

    await client.POST('/sesion/ingresar', { body: { correo: 'a@b.mx', contrasena: 'secreta' } })

    expect(receivedBody).toEqual({ correo: 'a@b.mx', contrasena: 'secreta' })
  })

  it('devuelve el recurso tal cual, sin envoltura', async () => {
    server.use(
      http.post(`${baseUrl}/sesion/ingresar`, () =>
        HttpResponse.json({ requiereDobleFactor: true, requiereAltaDobleFactor: false }),
      ),
    )

    const response = await client.POST('/sesion/ingresar', { body: { correo: 'a@b.mx', contrasena: 'x' } })

    expect(response).toEqual({ requiereDobleFactor: true, requiereAltaDobleFactor: false })
  })

  it('pide la cookie CSRF a la URL configurada', async () => {
    let requested = false
    server.use(
      http.get(`${baseUrl}/sesion/csrf`, () => {
        requested = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const csrfClient = new ApiClient<paths>({
      // Con otra base, la petición solo llega si sale de `csrfCookieUrl` y no se arma a partir de `baseUrl`.
      baseUrl: `${window.location.origin}/otra-base`,
      transport: createTransport(),
      invalidResponseTitle: () => 'Respuesta no válida',
      csrfCookieUrl: `${baseUrl}/sesion/csrf`,
    })

    await csrfClient.refreshCsrfToken()

    expect(requested).toBe(true)
  })

  it('no pide la cookie CSRF si no hay URL configurada', async () => {
    // Con onUnhandledRequest: 'error', cualquier petición haría fallar la prueba.
    await expect(client.refreshCsrfToken()).resolves.toBeUndefined()
  })

  it('devuelve undefined cuando la response no tiene cuerpo (204)', async () => {
    server.use(http.delete(`${baseUrl}/sesion`, () => new HttpResponse(null, { status: 204 })))

    await expect(client.DELETE('/sesion')).resolves.toBeUndefined()
  })

  it('un cuerpo con un archivo va como multipart/form-data, sin el content-type de JSON', async () => {
    let tipo = ''
    let cuerpo = ''
    server.use(
      http.put(`${baseUrl}/fraccionamientos/f1/residentes/r1/comprobante-propiedad`, async ({ request }) => {
        tipo = request.headers.get('content-type') ?? ''
        cuerpo = await request.text()
        return HttpResponse.json({ id: 'r1' })
      }),
    )

    await client.PUT('/fraccionamientos/{fraccionamientoId}/residentes/{residenteId}/comprobante-propiedad', {
      params: { path: { fraccionamientoId: 'f1', residenteId: 'r1' } },
      body: { comprobante: new Blob(['%PDF'], { type: 'application/pdf' }) },
    })

    expect(tipo).toMatch(/^multipart\/form-data; boundary=/)
    expect(cuerpo).toContain('Content-Disposition: form-data; name="comprobante"')
  })

  it('descarga un archivo con el nombre de su Content-Disposition', async () => {
    server.use(
      http.get(
        `${baseUrl}/fraccionamientos/f1/residentes/r1/comprobante-propiedad`,
        () =>
          new HttpResponse('%PDF-1.4', {
            headers: {
              'content-type': 'application/pdf',
              'content-disposition': 'attachment; filename="comprobante-propiedad.pdf"',
            },
          }),
      ),
    )

    const archivo = await client.download(
      '/fraccionamientos/{fraccionamientoId}/residentes/{residenteId}/comprobante-propiedad',
      { params: { path: { fraccionamientoId: 'f1', residenteId: 'r1' } } },
    )

    expect(archivo.fileName).toBe('comprobante-propiedad.pdf')
    expect(await archivo.blob.text()).toBe('%PDF-1.4')
  })

  it('una descarga que falla llega como ApiError con su problema', async () => {
    server.use(
      http.get(`${baseUrl}/fraccionamientos/f1/residentes/r1/comprobante-propiedad`, () =>
        HttpResponse.json(
          {
            type: 'urn:seguridad-privada:problema:comprobante-no-encontrado',
            title: 'No encontrado',
            status: 404,
          },
          { status: 404, headers: { 'content-type': 'application/problem+json' } },
        ),
      ),
    )

    const error = await client
      .download('/fraccionamientos/{fraccionamientoId}/residentes/{residenteId}/comprobante-propiedad', {
        params: { path: { fraccionamientoId: 'f1', residenteId: 'r1' } },
      })
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).slug).toBe('comprobante-no-encontrado')
  })

  // La única prueba de un error de `ApiClient` que corre con los dos transportes.
  it('convierte un 422 en ApiError con el problem RFC 9457', async () => {
    const problem = {
      type: 'urn:seguridad-privada:problema:validacion',
      title: 'Datos inválidos',
      status: 422,
      errores: [{ campo: 'correo', mensaje: 'Correo no válido' }],
    }
    server.use(
      http.post(`${baseUrl}/sesion/ingresar`, () =>
        HttpResponse.json(problem, { status: 422, headers: { 'content-type': 'application/problem+json' } }),
      ),
    )

    const error = await client
      .POST('/sesion/ingresar', { body: { correo: 'x', contrasena: 'y' } })
      .catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect((error as ApiError).status).toBe(422)
    expect((error as ApiError).slug).toBe('validacion')
    expect((error as ApiError).problem).toEqual(problem)
  })
})

describe('ApiClient cuando la petición no llega al API', () => {
  const html: TransportResponse = {
    status: 200,
    headers: { 'content-type': 'text/html' },
    body: '<!doctype html>',
  }

  it('avisa con un error legible cuando la respuesta es HTML inesperado', async () => {
    const client = createClient({ send: () => Promise.resolve(html) })

    await expect(client.GET('/sesion')).rejects.toThrow('Respuesta no válida')
  })
})
