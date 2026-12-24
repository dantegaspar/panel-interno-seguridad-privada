import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'

import {
  centavosAPesosTexto,
  esEstadoEquipo,
  esTipoEquipo,
  esUuid,
  movimientosPermitidos,
  pesosACentavos,
} from '../types'
import {
  asignarEquipo,
  darDeAltaEquipo,
  darDeAltaLoteTags,
  darDeBajaEquipo,
  devolverEquipo,
  editarEquipo,
  entregarTags,
  listarEntregasLote,
  listarEquipos,
  listarEstadoEquipo,
  listarLotesTags,
  listarMovimientosEquipo,
  listarReportesEquipo,
  listarTodosLosReportesEquipo,
  obtenerEquipo,
  registrarPerdidaEquipo,
  repararEquipo,
} from './equipo.api'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

const EQUIPO_ID = '11111111-1111-4111-8111-111111111111'
const FRACC_ID = '22222222-2222-4222-8222-222222222222'
const LOTE_ID = '33333333-3333-4333-8333-333333333333'

const equipoBase = {
  id: EQUIPO_ID,
  tipo: 'controlador',
  modelo: 'IG-C100',
  numeroSerie: 'SER-001',
  costoEnCentavos: 199999,
  estado: 'en_almacen',
  asignacion: null,
  finGarantia: '2027-06-15',
  creadoEn: '2026-12-01T12:00:00Z',
} as const

describe('equipo types helpers', () => {
  it('convierte pesos a centavos sin errores de punto flotante', () => {
    expect(pesosACentavos('19.99')).toBe(1999)
    expect(pesosACentavos('1250')).toBe(125000)
    expect(pesosACentavos('0.5')).toBe(50)
    expect(pesosACentavos('-1')).toBeNull()
    expect(pesosACentavos('10.123')).toBeNull()
    expect(pesosACentavos('abc')).toBeNull()
    expect(centavosAPesosTexto(125000)).toBe('1250')
    expect(centavosAPesosTexto(1999)).toBe('19.99')
  })

  it('valida valores de URL para tipo, estado y uuid', () => {
    expect(esTipoEquipo('controlador')).toBe(true)
    expect(esTipoEquipo('camara')).toBe(false)
    expect(esEstadoEquipo('en_reparacion')).toBe(true)
    expect(esEstadoEquipo('desconocido')).toBe(false)
    expect(esUuid(FRACC_ID)).toBe(true)
    expect(esUuid('no-es-uuid')).toBe(false)
  })

  it('determina los movimientos permitidos para cada estado del contrato', () => {
    expect(movimientosPermitidos('en_almacen')).toEqual({
      asignar: true,
      devolver: false,
      reparar: false,
      perder: true,
      darDeBaja: true,
    })
    expect(movimientosPermitidos('devuelto')).toEqual({
      asignar: true,
      devolver: false,
      reparar: false,
      perder: true,
      darDeBaja: true,
    })
    expect(movimientosPermitidos('asignado')).toEqual({
      asignar: false,
      devolver: true,
      reparar: true,
      perder: true,
      darDeBaja: true,
    })
    expect(movimientosPermitidos('instalado')).toEqual({
      asignar: false,
      devolver: true,
      reparar: true,
      perder: true,
      darDeBaja: true,
    })
    expect(movimientosPermitidos('en_reparacion')).toEqual({
      asignar: false,
      devolver: true,
      reparar: false,
      perder: true,
      darDeBaja: true,
    })
    expect(movimientosPermitidos('perdido')).toEqual({
      asignar: false,
      devolver: false,
      reparar: false,
      perder: false,
      darDeBaja: true,
    })
    expect(movimientosPermitidos('vendido')).toEqual({
      asignar: false,
      devolver: false,
      reparar: false,
      perder: false,
      darDeBaja: false,
    })
    expect(movimientosPermitidos('dado_de_baja')).toEqual({
      asignar: false,
      devolver: false,
      reparar: false,
      perder: false,
      darDeBaja: false,
    })
  })
})

describe('equipo.api', () => {
  it('lista equipos con filtros exactos y omite valores vacíos', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/equipos`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({ equipos: [equipoBase], pagina: 2, porPagina: 20, total: 21 })
      }),
    )

    const resultado = await listarEquipos({
      pagina: 2,
      tipo: 'controlador',
      estado: 'en_almacen',
      numeroSerie: '  SER ',
      fraccionamientoId: FRACC_ID,
      incluirVendidos: true,
    })

    const url = new URL(urlRecibida)
    expect(url.pathname).toBe('/api/v1/empresa/equipos')
    expect(Object.fromEntries(url.searchParams)).toEqual({
      pagina: '2',
      porPagina: '20',
      tipo: 'controlador',
      estado: 'en_almacen',
      numeroSerie: 'SER',
      fraccionamientoId: FRACC_ID,
      incluirVendidos: 'true',
    })
    expect(resultado.equipos[0]?.id).toBe(EQUIPO_ID)
  })

  it('obtiene la ficha de un equipo y valida la respuesta con Zod', async () => {
    server.use(http.get(`${baseUrl}/empresa/equipos/${EQUIPO_ID}`, () => HttpResponse.json(equipoBase)))

    const equipo = await obtenerEquipo(EQUIPO_ID)
    expect(equipo.costoEnCentavos).toBe(199999)
    expect(equipo.asignacion).toBeNull()
  })

  it('rechaza un equipo con estado fuera del contrato', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/equipos/${EQUIPO_ID}`, () =>
        HttpResponse.json({ ...equipoBase, estado: 'inventado' }),
      ),
    )

    await expect(obtenerEquipo(EQUIPO_ID)).rejects.toThrow()
  })

  it('da de alta un equipo convirtiendo pesos a centavos y omitiendo finGarantia vacío', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/equipos`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json(equipoBase, { status: 201 })
      }),
    )

    await darDeAltaEquipo({
      tipo: 'controlador',
      modelo: '  IG-C100 ',
      numeroSerie: ' SER-001 ',
      costoPesos: '1999.99',
      finGarantia: '',
      codigo: '123456',
    })

    expect(cuerpoRecibido).toEqual({
      codigo: '123456',
      tipo: 'controlador',
      modelo: 'IG-C100',
      numeroSerie: 'SER-001',
      costoEnCentavos: 199999,
    })
  })

  it('edita un equipo enviando solo los campos modificados y null para quitar garantía', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.patch(`${baseUrl}/empresa/equipos/${EQUIPO_ID}`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json({ ...equipoBase, finGarantia: null })
      }),
    )

    await editarEquipo(EQUIPO_ID, { codigo: '654321', finGarantia: null })

    expect(cuerpoRecibido).toEqual({ codigo: '654321', finGarantia: null })
  })

  it('lista el historial de movimientos de un equipo', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/equipos/${EQUIPO_ID}/movimientos`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({
          movimientos: [
            {
              id: 'm-1',
              tipo: 'alta',
              estadoAnterior: null,
              estadoNuevo: 'en_almacen',
              fraccionamientoId: null,
              modalidad: null,
              fechaDeEntrega: null,
              personalId: 'p-1',
              ocurridoEn: '2026-12-01T12:00:00Z',
              referencia: null,
              motivo: null,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        })
      }),
    )

    const resultado = await listarMovimientosEquipo(EQUIPO_ID, { pagina: 1 })
    expect(urlRecibida).toBe(`${baseUrl}/empresa/equipos/${EQUIPO_ID}/movimientos?pagina=1&porPagina=20`)
    expect(resultado.movimientos[0]?.estadoAnterior).toBeNull()
  })

  it('envía los cinco movimientos con cuerpos exactos y omite referencia vacía', async () => {
    const cuerpos: Record<string, unknown> = {}
    server.use(
      http.post(`${baseUrl}/empresa/equipos/${EQUIPO_ID}/asignacion`, async ({ request }) => {
        cuerpos.asignacion = await request.json()
        return HttpResponse.json({ ...equipoBase, estado: 'asignado' })
      }),
      http.post(`${baseUrl}/empresa/equipos/${EQUIPO_ID}/devolucion`, async ({ request }) => {
        cuerpos.devolucion = await request.json()
        return HttpResponse.json({ ...equipoBase, estado: 'devuelto' })
      }),
      http.post(`${baseUrl}/empresa/equipos/${EQUIPO_ID}/reparacion`, async ({ request }) => {
        cuerpos.reparacion = await request.json()
        return HttpResponse.json({ ...equipoBase, estado: 'en_reparacion' })
      }),
      http.post(`${baseUrl}/empresa/equipos/${EQUIPO_ID}/perdida`, async ({ request }) => {
        cuerpos.perdida = await request.json()
        return HttpResponse.json({ ...equipoBase, estado: 'perdido' })
      }),
      http.post(`${baseUrl}/empresa/equipos/${EQUIPO_ID}/baja`, async ({ request }) => {
        cuerpos.baja = await request.json()
        return HttpResponse.json({ ...equipoBase, estado: 'dado_de_baja' })
      }),
    )

    await asignarEquipo(EQUIPO_ID, {
      fraccionamientoId: FRACC_ID,
      modalidad: 'venta',
      fecha: '2026-12-20',
      referenciaActa: ' ACTA-99 ',
      codigo: '111111',
    })
    await devolverEquipo(EQUIPO_ID, { motivo: 'fin_del_contrato', referencia: '  ', codigo: '222222' })
    await repararEquipo(EQUIPO_ID, { motivo: 'falla', referencia: 'OS-12', codigo: '333333' })
    await registrarPerdidaEquipo(EQUIPO_ID, { motivo: 'robo', referencia: '', codigo: '444444' })
    await darDeBajaEquipo(EQUIPO_ID, { motivo: 'obsoleto', referencia: 'ACTA-B', codigo: '555555' })

    expect(cuerpos).toEqual({
      asignacion: {
        codigo: '111111',
        fraccionamientoId: FRACC_ID,
        modalidad: 'venta',
        fecha: '2026-12-20',
        referenciaActa: 'ACTA-99',
      },
      devolucion: { codigo: '222222', motivo: 'fin_del_contrato' },
      reparacion: { codigo: '333333', motivo: 'falla', referencia: 'OS-12' },
      perdida: { codigo: '444444', motivo: 'robo' },
      baja: { codigo: '555555', motivo: 'obsoleto', referencia: 'ACTA-B' },
    })
  })

  it('opera lotes de tags y entregas validando cuerpos y respuestas', async () => {
    let cuerpoAlta: unknown
    let cuerpoEntrega: unknown
    server.use(
      http.get(`${baseUrl}/empresa/lotes-tags`, () =>
        HttpResponse.json({
          lotes: [
            {
              id: LOTE_ID,
              proveedor: 'TagMX',
              tipoDeTag: 'UHF',
              cantidad: 100,
              entregados: 20,
              disponibles: 80,
              creadoEn: '2026-12-01T12:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.post(`${baseUrl}/empresa/lotes-tags`, async ({ request }) => {
        cuerpoAlta = await request.json()
        return HttpResponse.json(
          {
            id: LOTE_ID,
            proveedor: 'TagMX',
            tipoDeTag: 'UHF',
            cantidad: 100,
            entregados: 0,
            disponibles: 100,
            creadoEn: '2026-12-01T12:00:00Z',
          },
          { status: 201 },
        )
      }),
      http.get(`${baseUrl}/empresa/lotes-tags/${LOTE_ID}/entregas`, () =>
        HttpResponse.json({
          entregas: [
            {
              id: 'e-1',
              fraccionamientoId: FRACC_ID,
              cantidad: 20,
              entregadaEn: '2026-12-02T12:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.post(`${baseUrl}/empresa/lotes-tags/${LOTE_ID}/entregas`, async ({ request }) => {
        cuerpoEntrega = await request.json()
        return HttpResponse.json(
          {
            id: 'e-2',
            loteId: LOTE_ID,
            fraccionamientoId: FRACC_ID,
            cantidad: 15,
            entregadaEn: '2026-12-03T12:00:00Z',
            disponiblesDelLote: 65,
          },
          { status: 201 },
        )
      }),
    )

    const lotes = await listarLotesTags({ pagina: 1 })
    expect(lotes.lotes[0]?.disponibles).toBe(80)

    await darDeAltaLoteTags({
      proveedor: '  TagMX ',
      tipoDeTag: ' UHF ',
      cantidad: '100',
      codigo: '123456',
    })
    expect(cuerpoAlta).toEqual({
      codigo: '123456',
      proveedor: 'TagMX',
      tipoDeTag: 'UHF',
      cantidad: 100,
    })

    const entregas = await listarEntregasLote(LOTE_ID, { pagina: 1 })
    expect(entregas.entregas[0]?.cantidad).toBe(20)

    const entrega = await entregarTags(LOTE_ID, {
      fraccionamientoId: FRACC_ID,
      cantidad: '15',
      codigo: '654321',
    })
    expect(cuerpoEntrega).toEqual({
      codigo: '654321',
      fraccionamientoId: FRACC_ID,
      cantidad: 15,
    })
    expect(entrega.disponiblesDelLote).toBe(65)
  })

  it('consulta estado-equipo y reportes-equipo con Zod', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/estado-equipo`, () =>
        HttpResponse.json({
          fraccionamientos: [
            {
              fraccionamientoId: FRACC_ID,
              nombreFraccionamiento: 'Bosques del Sur',
              controladoresSinLatido: [
                {
                  controladorId: 'c-1',
                  casetaId: 'cas-1',
                  nombreCaseta: 'Principal',
                  ultimoLatidoEn: null,
                },
              ],
              certificadosPorVencer: [],
              lectoresConProblemas: [],
              tabletsSinSincronizar: [],
            },
          ],
          pagina: 1,
          porPagina: 50,
          total: 60,
        }),
      ),
      http.get(`${baseUrl}/empresa/reportes-equipo`, () =>
        HttpResponse.json({
          reportes: [
            {
              id: 'r-1',
              fraccionamientoId: FRACC_ID,
              nombreFraccionamiento: 'Bosques del Sur',
              equipoId: null,
              casetaId: 'cas-1',
              nombreCaseta: 'Principal',
              motivo: 'no_abre_la_pluma',
              texto: 'Detalle retirado por el plazo de conservación.',
              creadoEn: '2026-12-10T10:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
    )

    const estado = await listarEstadoEquipo({ pagina: 1 })
    expect(estado.total).toBe(60)
    expect(estado.fraccionamientos[0]?.controladoresSinLatido[0]?.ultimoLatidoEn).toBeNull()

    const reportes = await listarReportesEquipo({ pagina: 1 })
    expect(reportes.reportes[0]?.equipoId).toBeNull()
    expect(reportes.reportes[0]?.motivo).toBe('no_abre_la_pluma')
  })

  it('recorre todas las páginas de reportes abiertos con tope de 50', async () => {
    const consultas: string[] = []
    server.use(
      http.get(`${baseUrl}/empresa/reportes-equipo`, ({ request }) => {
        const url = new URL(request.url)
        const pagina = url.searchParams.get('pagina') ?? '1'
        consultas.push(`${pagina}:${url.searchParams.get('porPagina')}`)
        if (pagina === '1') {
          return HttpResponse.json({
            reportes: [
              {
                id: 'r-1',
                fraccionamientoId: FRACC_ID,
                nombreFraccionamiento: 'Bosques del Sur',
                equipoId: null,
                casetaId: null,
                nombreCaseta: null,
                motivo: 'no_abre_la_pluma',
                texto: 'Primero',
                creadoEn: '2026-12-10T10:00:00Z',
              },
            ],
            pagina: 1,
            porPagina: 50,
            total: 2,
          })
        }
        return HttpResponse.json({
          reportes: [
            {
              id: 'r-2',
              fraccionamientoId: 'otro-fracc',
              nombreFraccionamiento: 'Norte',
              equipoId: null,
              casetaId: null,
              nombreCaseta: null,
              motivo: 'otro',
              texto: 'Segundo',
              creadoEn: '2026-12-09T10:00:00Z',
            },
          ],
          pagina: 2,
          porPagina: 50,
          total: 2,
        })
      }),
    )

    const todos = await listarTodosLosReportesEquipo()
    expect(consultas).toEqual(['1:50', '2:50'])
    expect(todos.map((reporte) => reporte.id)).toEqual(['r-1', 'r-2'])
  })
})
