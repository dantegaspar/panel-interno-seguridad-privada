import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'

import {
  cambiarPapelesPersonal,
  darDeAltaPersonal,
  darDeBajaPersonal,
  listarPersonal,
  listarTodoElPersonal,
} from './personal.api'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

describe('personal.api', () => {
  it('lista personal paginado, acepta campos nulos y descarta papeles desconocidos', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/personal`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({
          personal: [
            {
              id: 'p-1',
              nombre: null,
              correo: null,
              papeles: ['direccion', 'papel_futuro'],
              altaEn: '2026-11-01T12:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        })
      }),
    )

    const resultado = await listarPersonal({ pagina: 1 })

    expect(urlRecibida).toBe(`${baseUrl}/empresa/personal?pagina=1&porPagina=20`)
    expect(resultado.personal[0]?.papeles).toEqual(['direccion'])
    expect(resultado.personal[0]?.nombre).toBeNull()
  })

  it('da de alta al personal enviando el teléfono con prefijo +52', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/personal`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json(
          { id: 'p-2', papeles: ['operacion', 'soporte'], yaTieneContrasena: true, correoEnviado: false },
          { status: 201 },
        )
      }),
    )

    const respuesta = await darDeAltaPersonal({
      nombre: '  Carlos Ruiz  ',
      correo: '  carlos@islasgower.mx ',
      telefono: '5512345678',
      papeles: ['operacion', 'soporte'],
      codigo: '112233',
    })

    expect(cuerpoRecibido).toEqual({
      codigo: '112233',
      nombre: 'Carlos Ruiz',
      correo: 'carlos@islasgower.mx',
      telefono: '+525512345678',
      papeles: ['operacion', 'soporte'],
    })
    expect(respuesta).toEqual({
      id: 'p-2',
      papeles: ['operacion', 'soporte'],
      yaTieneContrasena: true,
      correoEnviado: false,
    })
  })

  it('cambia los papeles de una persona con código', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.put(`${baseUrl}/empresa/personal/p-2/papeles`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json({ id: 'p-2', papeles: ['cobranza'] })
      }),
    )

    const respuesta = await cambiarPapelesPersonal('p-2', { papeles: ['cobranza'], codigo: '445566' })

    expect(cuerpoRecibido).toEqual({ codigo: '445566', papeles: ['cobranza'] })
    expect(respuesta).toEqual({ id: 'p-2', papeles: ['cobranza'] })
  })

  it('da de baja a una persona con código y acepta 204', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/personal/p-2/baja`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await darDeBajaPersonal('p-2', { codigo: '778899' })

    expect(cuerpoRecibido).toEqual({ codigo: '778899' })
  })

  it('recorre todas las páginas al listar todo el personal', async () => {
    const urls: string[] = []
    server.use(
      http.get(`${baseUrl}/empresa/personal`, ({ request }) => {
        urls.push(request.url)
        const pagina = Number(new URL(request.url).searchParams.get('pagina'))
        if (pagina === 1) {
          return HttpResponse.json({
            personal: [
              {
                id: 'p-1',
                nombre: 'Persona Uno',
                correo: 'uno@islasgower.mx',
                papeles: ['direccion'],
                altaEn: '2026-11-01T12:00:00Z',
              },
            ],
            pagina: 1,
            porPagina: 50,
            total: 2,
          })
        }
        return HttpResponse.json({
          personal: [
            {
              id: 'p-2',
              nombre: 'Persona Dos',
              correo: 'dos@islasgower.mx',
              papeles: ['soporte'],
              altaEn: '2026-11-02T12:00:00Z',
            },
          ],
          pagina: 2,
          porPagina: 50,
          total: 2,
        })
      }),
    )

    const todos = await listarTodoElPersonal()

    expect(urls).toEqual([
      `${baseUrl}/empresa/personal?pagina=1&porPagina=50`,
      `${baseUrl}/empresa/personal?pagina=2&porPagina=50`,
    ])
    expect(todos.map((persona) => persona.id)).toEqual(['p-1', 'p-2'])
  })
})
