import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'

import {
  abrirOrdenServicio,
  cancelarOrdenServicio,
  cerrarOrdenServicio,
  listarLevantamientos,
  listarOrdenesServicio,
  registrarLevantamiento,
} from './orden-servicio.api'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

describe('orden-servicio.api', () => {
  it('lista órdenes de servicio con filtros opcionales y valida valores nulos', async () => {
    const urls: string[] = []
    server.use(
      http.get(`${baseUrl}/empresa/ordenes-servicio`, ({ request }) => {
        urls.push(request.url)
        return HttpResponse.json({
          ordenes: [
            {
              id: 'ord-1',
              fraccionamientoId: 'f-1',
              tipo: 'instalacion',
              casetaId: null,
              equipos: [],
              equiposNuevos: [],
              reporteEquipoId: null,
              tecnicoId: 'tec-1',
              estado: 'abierta',
              abiertaEn: '2026-12-20T10:00:00Z',
              cerradaEn: null,
              canceladaEn: null,
              motivoCancelacion: null,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        })
      }),
    )

    const sinFiltros = await listarOrdenesServicio({ pagina: 1 })
    await listarOrdenesServicio({
      pagina: 2,
      porPagina: 50,
      fraccionamientoId: 'f-1',
      tipo: 'reemplazo',
      estado: 'cerrada',
    })

    expect(urls[0]).toBe(`${baseUrl}/empresa/ordenes-servicio?pagina=1&porPagina=20`)
    expect(urls[1]).toBe(
      `${baseUrl}/empresa/ordenes-servicio?pagina=2&porPagina=50&fraccionamientoId=f-1&tipo=reemplazo&estado=cerrada`,
    )
    expect(sinFiltros.ordenes[0]?.casetaId).toBeNull()
    expect(sinFiltros.ordenes[0]?.motivoCancelacion).toBeNull()
  })

  it('abre orden enviando equiposNuevos solo en reemplazo y omitiendo opcionales vacíos', async () => {
    const cuerpos: unknown[] = []
    server.use(
      http.post(`${baseUrl}/empresa/ordenes-servicio`, async ({ request }) => {
        const body = (await request.json()) as { tipo: string; equipos?: string[]; equiposNuevos?: string[] }
        cuerpos.push(body)
        return HttpResponse.json(
          {
            id: 'ord-2',
            fraccionamientoId: 'f-1',
            tipo: body.tipo,
            casetaId: null,
            equipos: body.equipos ?? [],
            equiposNuevos: body.equiposNuevos ?? [],
            reporteEquipoId: null,
            tecnicoId: 'tec-1',
            estado: 'abierta',
            abiertaEn: '2026-12-20T10:00:00Z',
            cerradaEn: null,
            canceladaEn: null,
            motivoCancelacion: null,
          },
          { status: 201 },
        )
      }),
    )

    await abrirOrdenServicio({
      fraccionamientoId: 'f-1',
      tipo: 'mantenimiento',
      casetaId: '',
      equipos: [],
      equiposNuevos: ['eq-no-debe-ir'],
      reporteEquipoId: '',
    })

    await abrirOrdenServicio({
      fraccionamientoId: 'f-1',
      tipo: 'reemplazo',
      casetaId: 'cas-1',
      equipos: ['eq-1'],
      equiposNuevos: [],
      reporteEquipoId: 'rep-1',
    })

    expect(cuerpos[0]).toEqual({
      fraccionamientoId: 'f-1',
      tipo: 'mantenimiento',
      equipos: [],
    })
    expect(cuerpos[1]).toEqual({
      fraccionamientoId: 'f-1',
      tipo: 'reemplazo',
      casetaId: 'cas-1',
      equipos: ['eq-1'],
      equiposNuevos: [],
      reporteEquipoId: 'rep-1',
    })
  })

  it('cierra y cancela órdenes enviando únicamente los campos correspondientes', async () => {
    const cuerposCierre: unknown[] = []
    const cuerposCancelacion: unknown[] = []

    server.use(
      http.post(`${baseUrl}/empresa/ordenes-servicio/ord-1/cierre`, async ({ request }) => {
        cuerposCierre.push(await request.json())
        return HttpResponse.json({
          id: 'ord-1',
          fraccionamientoId: 'f-1',
          tipo: 'instalacion',
          casetaId: 'cas-1',
          equipos: ['eq-1'],
          equiposNuevos: [],
          reporteEquipoId: null,
          tecnicoId: 'tec-1',
          estado: 'cerrada',
          abiertaEn: '2026-12-20T10:00:00Z',
          cerradaEn: '2026-12-21T10:00:00Z',
          canceladaEn: null,
          motivoCancelacion: null,
        })
      }),
      http.post(`${baseUrl}/empresa/ordenes-servicio/ord-1/cancelacion`, async ({ request }) => {
        cuerposCancelacion.push(await request.json())
        return HttpResponse.json({
          id: 'ord-1',
          fraccionamientoId: 'f-1',
          tipo: 'instalacion',
          casetaId: null,
          equipos: [],
          equiposNuevos: [],
          reporteEquipoId: null,
          tecnicoId: 'tec-1',
          estado: 'cancelada',
          abiertaEn: '2026-12-20T10:00:00Z',
          cerradaEn: null,
          canceladaEn: '2026-12-21T10:00:00Z',
          motivoCancelacion: 'otro',
        })
      }),
    )

    await cerrarOrdenServicio('ord-1', { codigo: '123456' })
    await cerrarOrdenServicio('ord-1', {
      codigo: '654321',
      tablets: [{ equipoId: 'eq-1', tabletId: 'tab-1' }],
    })

    await cancelarOrdenServicio('ord-1', {
      clave: 'a_pedido_del_cliente',
      texto: '   ',
      codigo: '111222',
    })
    await cancelarOrdenServicio('ord-1', {
      clave: 'otro',
      texto: '  El cliente cambió la fecha de obra.  ',
      codigo: '333444',
    })

    expect(cuerposCierre).toEqual([
      { codigo: '123456' },
      { codigo: '654321', tablets: [{ equipoId: 'eq-1', tabletId: 'tab-1' }] },
    ])
    expect(cuerposCancelacion).toEqual([
      { codigo: '111222', motivo: { clave: 'a_pedido_del_cliente' } },
      {
        codigo: '333444',
        motivo: { clave: 'otro', texto: 'El cliente cambió la fecha de obra.' },
      },
    ])
  })

  it('lista y registra levantamientos con caseta opcional y distancia numérica', async () => {
    let urlLista = ''
    const cuerposRegistro: unknown[] = []
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/levantamientos`, ({ request }) => {
        urlLista = request.url
        return HttpResponse.json({
          levantamientos: [
            {
              id: 'lev-1',
              fraccionamientoId: 'f-1',
              casetaId: null,
              marcaPluma: 'FAAC',
              tipoRed: '4g',
              electricidad: '110V con tierra física',
              distanciaLecturaMetros: 4.5,
              personalId: 'per-1',
              creadoEn: '2026-12-22T14:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        })
      }),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/levantamientos`, async ({ request }) => {
        const body = (await request.json()) as {
          casetaId?: string
          marcaPluma: string
          tipoRed: 'ethernet' | 'wifi' | '4g'
          electricidad: string
          distanciaLecturaMetros: number
        }
        cuerposRegistro.push(body)
        return HttpResponse.json(
          {
            id: 'lev-2',
            fraccionamientoId: 'f-1',
            casetaId: body.casetaId ?? null,
            marcaPluma: body.marcaPluma,
            tipoRed: body.tipoRed,
            electricidad: body.electricidad,
            distanciaLecturaMetros: body.distanciaLecturaMetros,
            personalId: 'per-1',
            creadoEn: '2026-12-23T10:00:00Z',
          },
          { status: 201 },
        )
      }),
    )

    const lista = await listarLevantamientos('f-1', { pagina: 1 })
    await registrarLevantamiento('f-1', {
      casetaId: '',
      marcaPluma: '  Came  ',
      tipoRed: 'ethernet',
      electricidad: '  Toma regulada  ',
      distanciaLecturaMetros: '6.5',
    })
    await registrarLevantamiento('f-1', {
      casetaId: 'cas-1',
      marcaPluma: 'FAAC',
      tipoRed: 'wifi',
      electricidad: '110V',
      distanciaLecturaMetros: '8',
    })

    expect(urlLista).toBe(`${baseUrl}/empresa/fraccionamientos/f-1/levantamientos?pagina=1&porPagina=20`)
    expect(lista.levantamientos[0]?.casetaId).toBeNull()
    expect(cuerposRegistro).toEqual([
      {
        marcaPluma: 'Came',
        tipoRed: 'ethernet',
        electricidad: 'Toma regulada',
        distanciaLecturaMetros: 6.5,
      },
      {
        casetaId: 'cas-1',
        marcaPluma: 'FAAC',
        tipoRed: 'wifi',
        electricidad: '110V',
        distanciaLecturaMetros: 8,
      },
    ])
  })
})
