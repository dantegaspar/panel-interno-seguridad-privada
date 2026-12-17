import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'

import { createAxiosTransport } from './axios-transport'
import { NetworkError } from './http-transport'

const url = `${window.location.origin}/api/v1/sesion`
const server = createMswServer()

describe('createAxiosTransport: cuando la petición falla', () => {
  const transport = createAxiosTransport()

  it('sin red lanza NetworkError y conserva el error de axios como causa', async () => {
    server.use(http.get(url, () => HttpResponse.error()))

    const error = await transport.send({ method: 'GET', url, headers: {} }).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(NetworkError)
    expect((error as NetworkError).cause).toMatchObject({ code: 'ERR_NETWORK' })
  })

  it('la causa no arrastra la petición: ni el cuerpo con la contraseña ni las cabeceras', async () => {
    server.use(http.post(url, () => HttpResponse.error()))

    const error = await transport
      .send({ method: 'POST', url, headers: {}, body: '{"contrasena":"secreta-123"}' })
      .catch((e: unknown) => e)

    const causa = (error as NetworkError).cause as Record<string, unknown>
    expect(causa).not.toHaveProperty('config')
    expect(causa).not.toHaveProperty('request')
    expect(JSON.stringify(causa)).not.toContain('secreta-123')
  })

  it('una petición cancelada sale tal cual y no se confunde con la falta de red', async () => {
    server.use(
      http.get(url, async () => {
        await delay('infinite')
        return new HttpResponse(null)
      }),
    )
    const controller = new AbortController()

    const pendiente = transport
      .send({ method: 'GET', url, headers: {}, signal: controller.signal })
      .catch((e: unknown) => e)
    controller.abort()
    const error = await pendiente

    expect(error).not.toBeInstanceOf(NetworkError)
    expect(error).toMatchObject({ code: 'ERR_CANCELED' })
  })

  it('un 500 vuelve como respuesta y no lanza', async () => {
    server.use(http.get(url, () => new HttpResponse('falló', { status: 500 })))

    await expect(transport.send({ method: 'GET', url, headers: {} })).resolves.toMatchObject({
      status: 500,
      body: 'falló',
    })
  })
})
