import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'

import {
  buscarResidente,
  cerrarSesionesResidente,
  reenviarEnlaceAdministrador,
  restablecerDobleFactorAdministrador,
} from './soporte.api'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

describe('soporte.api', () => {
  it('busca un residente enviando el teléfono con +52 y el motivo sin código', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/residentes/busqueda`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json({
          residenteId: 'r-1',
          tipo: 'residente',
          vinculo: 'aprobado',
          dispositivoVinculadoDesde: '2026-11-10T18:00:00Z',
        })
      }),
    )

    const resultado = await buscarResidente({
      fraccionamientoId: 'f-1',
      telefono: ' 5512345678 ',
      clave: 'perdio_su_telefono',
      texto: '  El titular solicita apoyo por extravío  ',
    })

    expect(cuerpoRecibido).toEqual({
      telefono: '+525512345678',
      motivo: {
        clave: 'perdio_su_telefono',
        texto: 'El titular solicita apoyo por extravío',
      },
    })
    expect(resultado).toEqual({
      residenteId: 'r-1',
      tipo: 'residente',
      vinculo: 'aprobado',
      dispositivoVinculadoDesde: '2026-11-10T18:00:00Z',
    })
  })

  it('cierra las sesiones de un residente con código y motivo y acepta 204', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/residentes/r-1/cierre-sesiones`,
        async ({ request }) => {
          cuerpoRecibido = await request.json()
          return new HttpResponse(null, { status: 204 })
        },
      ),
    )

    await cerrarSesionesResidente('f-1', 'r-1', {
      codigo: '123456',
      clave: 'a_pedido_del_cliente',
      texto: '  Solicitud recibida por mesa de ayuda  ',
    })

    expect(cuerpoRecibido).toEqual({
      codigo: '123456',
      motivo: {
        clave: 'a_pedido_del_cliente',
        texto: 'Solicitud recibida por mesa de ayuda',
      },
    })
  })

  it('restablece el doble factor de un administrador con código y acepta 204', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/administradores/a-1/doble-factor/restablecimiento`,
        async ({ request }) => {
          cuerpoRecibido = await request.json()
          return new HttpResponse(null, { status: 204 })
        },
      ),
    )

    await restablecerDobleFactorAdministrador('f-1', 'a-1', { codigo: '654321' })

    expect(cuerpoRecibido).toEqual({ codigo: '654321' })
  })

  it('reenvía el enlace de contraseña de un administrador y valida correoEnviado', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/administradores/a-1/enlace-contrasena`,
        async ({ request }) => {
          cuerpoRecibido = await request.json()
          return HttpResponse.json({ correoEnviado: false }, { status: 202 })
        },
      ),
    )

    const respuesta = await reenviarEnlaceAdministrador('f-1', 'a-1', { codigo: '112233' })

    expect(cuerpoRecibido).toEqual({ codigo: '112233' })
    expect(respuesta).toEqual({ correoEnviado: false })
  })

  it('rechaza respuestas con enum desconocido al buscar residente', async () => {
    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/residentes/busqueda`, () =>
        HttpResponse.json({
          residenteId: 'r-1',
          tipo: 'otro_tipo',
          vinculo: 'aprobado',
          dispositivoVinculadoDesde: null,
        }),
      ),
    )

    await expect(
      buscarResidente({
        fraccionamientoId: 'f-1',
        telefono: '5512345678',
        clave: 'otro',
        texto: 'Motivo de soporte válido',
      }),
    ).rejects.toThrow()
  })
})
