import { afterEach, describe, expect, it, vi } from 'vitest'

import type { HttpMethod, HttpTransport } from './http-transport'
import {
  clearMockHandlers,
  createMockTransport,
  registerMockHandlers,
  setRealBackendRoutes,
  setSimulatedBackend,
} from './mock-transport'

const baseUrl = `${window.location.origin}/api/v1`

function realTransport(): HttpTransport & { send: ReturnType<typeof vi.fn> } {
  return {
    send: vi.fn(() =>
      Promise.resolve({
        status: 200,
        headers: { 'content-type': 'application/json' },
        body: '"real"',
      }),
    ),
  }
}

afterEach(() => {
  clearMockHandlers()
  setSimulatedBackend(null)
  setRealBackendRoutes(null)
})

describe('createMockTransport', () => {
  it('responde con el manejador cuando la ruta coincide y pasa los parámetros', async () => {
    const real = realTransport()
    registerMockHandlers([
      {
        method: 'GET',
        path: '/fraccionamientos/{fraccionamientoId}/zonas',
        resolve: (peticion) => ({
          body: [peticion.params.fraccionamientoId, peticion.query.get('a')],
        }),
      },
    ])
    const transport = createMockTransport(real, { baseUrl, delayMs: 0 })

    const respuesta = await transport.send({
      method: 'GET',
      url: `${baseUrl}/fraccionamientos/f%201/zonas?a=b`,
      headers: {},
    })

    expect(JSON.parse(respuesta.body)).toEqual(['f 1', 'b'])
    expect(real.send).not.toHaveBeenCalled()
  })

  it('manda al backend real lo que ningún manejador atiende', async () => {
    const real = realTransport()
    registerMockHandlers([{ method: 'POST', path: '/zonas', resolve: () => ({}) }])
    const transport = createMockTransport(real, { baseUrl, delayMs: 0 })

    await transport.send({ method: 'GET', url: `${baseUrl}/zonas`, headers: {} })

    expect(real.send).toHaveBeenCalledOnce()
  })

  it('responde 204 sin cuerpo y convierte una excepción del manejador en 500', async () => {
    registerMockHandlers([
      { method: 'DELETE', path: '/zonas/{id}', resolve: () => ({}) },
      {
        method: 'GET',
        path: '/falla',
        resolve: () => {
          throw new Error('sin datos')
        },
      },
    ])
    const transport = createMockTransport(realTransport(), { baseUrl, delayMs: 0 })

    const borrado = await transport.send({ method: 'DELETE', url: `${baseUrl}/zonas/1`, headers: {} })
    const falla = await transport.send({ method: 'GET', url: `${baseUrl}/falla`, headers: {} })

    expect(borrado).toMatchObject({ status: 204, body: '' })
    expect(falla.status).toBe(500)
    expect(JSON.parse(falla.body)).toMatchObject({ detail: 'sin datos' })
  })

  it('permite completar datos reales con fetchJson', async () => {
    const real = realTransport()
    registerMockHandlers([
      {
        method: 'GET',
        path: '/lectores',
        resolve: async (_peticion, contexto) => ({
          body: await contexto.fetchJson('GET', '/casetas'),
        }),
      },
    ])
    const transport = createMockTransport(real, { baseUrl, delayMs: 0 })

    const respuesta = await transport.send({ method: 'GET', url: `${baseUrl}/lectores`, headers: {} })

    expect(JSON.parse(respuesta.body)).toEqual('real')
    expect(real.send).toHaveBeenCalledWith(expect.objectContaining({ url: `${baseUrl}/casetas` }))
  })
})

describe('createMockTransport: lo conectado al API y lo demás a los datos de prueba', () => {
  const send = (real: HttpTransport, path: string, method: HttpMethod = 'GET') =>
    createMockTransport(real, { baseUrl }).send({ method, url: baseUrl + path, headers: {} })
  const onlyReadSession = () => setRealBackendRoutes((method, path) => method === 'GET' && path === '/sesion')

  it('una ruta sin conectar la responde el backend simulado y no sale a la red', async () => {
    const real = realTransport()
    const simulado = realTransport()
    setSimulatedBackend(simulado)
    onlyReadSession()

    await send(real, '/zonas?pagina=2')
    await send(real, '/sesion', 'POST')

    expect(simulado.send).toHaveBeenCalledTimes(2)
    expect(real.send).not.toHaveBeenCalled()
  })

  it('una ruta conectada sale al API aunque tenga manejador', async () => {
    const real = realTransport()
    setSimulatedBackend(realTransport())
    onlyReadSession()
    registerMockHandlers([{ method: 'GET', path: '/sesion', resolve: () => ({ body: 'mock' }) }])

    await send(real, '/sesion')

    expect(real.send).toHaveBeenCalledOnce()
  })

  it('sin backend simulado (las pruebas), todo sale a la red', async () => {
    const real = realTransport()

    await send(real, '/zonas')

    expect(real.send).toHaveBeenCalledOnce()
  })
})
