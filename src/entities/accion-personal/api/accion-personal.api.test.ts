import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'

import { listarAccionesPersonal } from './accion-personal.api'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

describe('accion-personal.api', () => {
  it('envía solo los filtros presentes y valida nulos y enums de la bitácora', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/acciones`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({
          acciones: [
            {
              id: 'acc-1',
              ocurridaEn: '2026-12-20T16:15:00Z',
              personalId: null,
              papel: null,
              accion: 'primera_direccion_por_consola',
              clienteId: null,
              fraccionamientoId: null,
              afectado: { tabla: 'empresa.personal', id: 'p-1' },
              cambioDePapeles: null,
              motivo: null,
            },
            {
              id: 'acc-2',
              ocurridaEn: '2026-12-21T10:00:00Z',
              personalId: 'p-1',
              papel: 'direccion',
              accion: 'cambio_papeles_personal',
              clienteId: null,
              fraccionamientoId: null,
              afectado: { tabla: 'empresa.personal', id: 'p-2' },
              cambioDePapeles: { antes: ['soporte'], despues: ['soporte', 'operacion'] },
              motivo: { clave: 'a_pedido_del_cliente', texto: 'Sin detalle.' },
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 2,
          desde: '2026-12-17',
          hasta: '2026-12-23',
        })
      }),
    )

    const resultado = await listarAccionesPersonal({
      pagina: 1,
      desde: '2026-12-17',
      hasta: '',
      accion: 'cambio_papeles_personal',
      fraccionamientoId: undefined,
    })

    expect(urlRecibida).toBe(
      `${baseUrl}/empresa/acciones?pagina=1&porPagina=20&desde=2026-12-17&accion=cambio_papeles_personal`,
    )
    expect(resultado.acciones[0]?.personalId).toBeNull()
    expect(resultado.acciones[1]?.cambioDePapeles?.despues).toEqual(['soporte', 'operacion'])
    expect(resultado.desde).toBe('2026-12-17')
  })

  it('rechaza acciones que no estén en el contrato', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/acciones`, () =>
        HttpResponse.json({
          acciones: [
            {
              id: 'acc-1',
              ocurridaEn: '2026-12-20T16:15:00Z',
              personalId: 'p-1',
              papel: 'direccion',
              accion: 'accion_desconocida',
              clienteId: null,
              fraccionamientoId: null,
              afectado: null,
              cambioDePapeles: null,
              motivo: null,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
          desde: '2026-12-17',
          hasta: '2026-12-23',
        }),
      ),
    )

    await expect(listarAccionesPersonal({ pagina: 1 })).rejects.toThrow()
  })
})
