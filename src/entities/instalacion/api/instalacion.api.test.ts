import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'

import {
  confirmarVinculacionControlador,
  darDeAltaCarril,
  darDeAltaCaseta,
  darDeAltaCentinela,
  darDeAltaControlador,
  darDeAltaLector,
  darDeBajaCentinela,
  listarCentinelas,
  listarOrdenesParaRetiro,
  listarTodosLosCentinelas,
  obtenerCasetasInstalacion,
  pedirCodigoVinculacionControlador,
  pedirCodigoVinculacionTablet,
  retirarCertificadoControlador,
} from './instalacion.api'
import { esquemaAltaCentinela } from '../types'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

describe('instalacion.api', () => {
  it('obtiene casetas sin parámetros de consulta y valida su estructura', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({
          casetas: [
            {
              id: 'cas-1',
              nombre: 'Caseta Norte',
              tipoRed: 'ethernet',
              carriles: [
                {
                  id: 'car-1',
                  nombre: 'Entrada 1',
                  tipo: 'vehicular',
                  sentido: 'entrada',
                  controladorId: 'ctl-1',
                  numeroRelevador: 1,
                  lectorTag: null,
                },
              ],
              controladores: [
                {
                  id: 'ctl-1',
                  numeroSerie: 'CTRL-001',
                  modelo: 'ZK-C3',
                  tieneCertificado: false,
                },
              ],
              tablets: [
                {
                  id: 'tab-1',
                  nombre: 'Tablet 1',
                  estaActivada: false,
                  estaRegistrada: true,
                  creadoEn: '2026-12-01T12:00:00Z',
                },
              ],
            },
          ],
        })
      }),
    )

    const resultado = await obtenerCasetasInstalacion('f-1')

    expect(urlRecibida).toBe(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`)
    expect(resultado.casetas[0]?.carriles[0]?.lectorTag).toBeNull()
    expect(resultado.casetas[0]?.controladores[0]?.tieneCertificado).toBe(false)
  })

  it('da de alta caseta, controlador, carril con y sin controlador y lector', async () => {
    let cuerpoCaseta: unknown
    let cuerpoControlador: unknown
    const cuerposCarril: unknown[] = []
    let cuerpoLector: unknown

    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`, async ({ request }) => {
        cuerpoCaseta = await request.json()
        return HttpResponse.json({ id: 'cas-1', nombre: 'Caseta Sur', tipoRed: 'wifi' }, { status: 201 })
      }),
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/casetas/cas-1/controladores`,
        async ({ request }) => {
          cuerpoControlador = await request.json()
          return HttpResponse.json(
            { id: 'ctl-1', numeroSerie: 'SN-1', modelo: 'C3', tieneCertificado: false },
            { status: 201 },
          )
        },
      ),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/casetas/cas-1/carriles`, async ({ request }) => {
        cuerposCarril.push(await request.json())
        return HttpResponse.json(
          {
            id: 'car-1',
            nombre: 'Entrada',
            tipo: 'vehicular',
            sentido: 'entrada',
            controladorId: null,
            numeroRelevador: null,
            lectorTag: null,
          },
          { status: 201 },
        )
      }),
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/carriles/car-1/lectores-tags`,
        async ({ request }) => {
          cuerpoLector = await request.json()
          return HttpResponse.json(
            { id: 'lec-1', carrilId: 'car-1', numeroSerie: 'TAG-1', modelo: 'UHF-10' },
            { status: 201 },
          )
        },
      ),
    )

    await darDeAltaCaseta('f-1', { nombre: '  Caseta Sur  ', tipoRed: 'wifi', codigo: '123456' })
    await darDeAltaControlador('f-1', 'cas-1', {
      equipoId: 'eq-1',
      modelo: '  C3  ',
      tieneRespaldo4g: true,
      codigo: '123456',
    })
    await darDeAltaCarril('f-1', 'cas-1', {
      nombre: '  Peatonal  ',
      tipo: 'peatonal',
      sentido: 'entrada',
      uso: 'compartido',
      controladorId: '',
      numeroRelevador: '',
      tieneSenalesEstado: true,
      codigo: '123456',
    })
    await darDeAltaCarril('f-1', 'cas-1', {
      nombre: 'Vehicular',
      tipo: 'vehicular',
      sentido: 'salida',
      uso: 'exclusivo',
      controladorId: 'ctl-1',
      numeroRelevador: '2',
      tieneSenalesEstado: true,
      codigo: '123456',
    })
    await darDeAltaLector('f-1', 'car-1', {
      equipoId: 'eq-2',
      modelo: '  UHF-10  ',
      numeroPuerto: '3',
      codigo: '123456',
    })

    expect(cuerpoCaseta).toEqual({ nombre: 'Caseta Sur', tipoRed: 'wifi', codigo: '123456' })
    expect(cuerpoControlador).toEqual({
      equipoId: 'eq-1',
      modelo: 'C3',
      tieneRespaldo4g: true,
      codigo: '123456',
    })
    expect(cuerposCarril[0]).toEqual({
      nombre: 'Peatonal',
      tipo: 'peatonal',
      sentido: 'entrada',
      uso: 'compartido',
      tieneSenalesEstado: false,
      codigo: '123456',
    })
    expect(cuerposCarril[1]).toEqual({
      nombre: 'Vehicular',
      tipo: 'vehicular',
      sentido: 'salida',
      uso: 'exclusivo',
      controladorId: 'ctl-1',
      numeroRelevador: 2,
      tieneSenalesEstado: true,
      codigo: '123456',
    })
    expect(cuerpoLector).toEqual({
      equipoId: 'eq-2',
      modelo: 'UHF-10',
      numeroPuerto: 3,
      codigo: '123456',
    })
  })

  it('solicita códigos de vinculación, confirma certificado y retira certificado dentro de una orden', async () => {
    let urlOrdenes = ''
    const cuerposRetiro: unknown[] = []
    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/tablets/codigo-vinculacion`, async ({ request }) => {
        expect(await request.json()).toEqual({ casetaId: 'cas-1', nombre: 'Tablet Acceso', codigo: '123456' })
        return HttpResponse.json({ codigo: 'QR-TAB-1', expiraEn: '2026-12-23T12:10:00Z' })
      }),
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/controladores/ctl-1/codigo-vinculacion`,
        async ({ request }) => {
          expect(await request.json()).toEqual({ codigo: '123456' })
          return HttpResponse.json({ codigo: 'CTL-COD-1', venceEn: '2026-12-23T12:10:00Z' })
        },
      ),
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/controladores/ctl-1/certificado/confirmacion`,
        async ({ request }) => {
          expect(await request.json()).toEqual({ codigo: '123456', huella: 'a1b2c3d4e5f60718' })
          return HttpResponse.json({
            id: 'ctl-1',
            casetaId: 'cas-1',
            certificadoVenceEn: '2027-12-23T12:00:00Z',
          })
        },
      ),
      http.get(`${baseUrl}/empresa/ordenes-servicio`, ({ request }) => {
        urlOrdenes = request.url
        return HttpResponse.json({
          ordenes: [
            {
              id: 'ord-1',
              fraccionamientoId: 'f-1',
              tipo: 'mantenimiento',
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
            {
              id: 'ord-2',
              fraccionamientoId: 'f-1',
              tipo: 'reparacion',
              casetaId: 'cas-1',
              equipos: ['eq-1'],
              equiposNuevos: [],
              reporteEquipoId: null,
              tecnicoId: 'tec-1',
              estado: 'abierta',
              abiertaEn: '2026-12-21T10:00:00Z',
              cerradaEn: null,
              canceladaEn: null,
              motivoCancelacion: null,
            },
            {
              id: 'ord-3',
              fraccionamientoId: 'f-1',
              tipo: 'reemplazo',
              casetaId: 'cas-1',
              equipos: ['eq-1', 'eq-2', 'eq-3'],
              equiposNuevos: ['eq-2', 'eq-3'],
              reporteEquipoId: null,
              tecnicoId: 'tec-1',
              estado: 'abierta',
              abiertaEn: '2026-12-22T10:00:00Z',
              cerradaEn: null,
              canceladaEn: null,
              motivoCancelacion: null,
            },
          ],
          pagina: 1,
          porPagina: 50,
          total: 3,
        })
      }),
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/controladores/ctl-1/certificado/retiro`,
        async ({ request }) => {
          cuerposRetiro.push(await request.json())
          return new HttpResponse(null, { status: 204 })
        },
      ),
    )

    const resTablet = await pedirCodigoVinculacionTablet('f-1', 'cas-1', {
      nombre: '  Tablet Acceso ',
      codigo: '123456',
    })
    const resCtrl = await pedirCodigoVinculacionControlador('f-1', 'ctl-1', { codigo: '123456' })
    const resConfirm = await confirmarVinculacionControlador('f-1', 'ctl-1', {
      huella: ' a1b2c3d4e5f60718 ',
      codigo: '123456',
    })
    const ordenes = await listarOrdenesParaRetiro('f-1')
    await retirarCertificadoControlador('f-1', 'ctl-1', {
      ordenServicioId: 'ord-2',
      equipoNuevoId: '',
      codigo: '123456',
    })
    await retirarCertificadoControlador('f-1', 'ctl-1', {
      ordenServicioId: 'ord-3',
      equipoNuevoId: 'eq-2',
      codigo: '654321',
    })

    expect(resTablet.codigo).toBe('QR-TAB-1')
    expect(resCtrl.codigo).toBe('CTL-COD-1')
    expect(resConfirm.certificadoVenceEn).toBe('2027-12-23T12:00:00Z')
    expect(urlOrdenes).toBe(
      `${baseUrl}/empresa/ordenes-servicio?fraccionamientoId=f-1&estado=abierta&pagina=1&porPagina=50`,
    )
    expect(ordenes.map((o) => o.id)).toEqual(['ord-2', 'ord-3'])
    expect(cuerposRetiro).toEqual([
      { codigo: '123456', ordenServicioId: 'ord-2' },
      { codigo: '654321', ordenServicioId: 'ord-3', equipoNuevoId: 'eq-2' },
    ])
  })

  it('lista Centinelas paginados y recorre todas las páginas incluyendo equipo nulo', async () => {
    const urls: string[] = []
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/centinelas`, ({ request }) => {
        urls.push(request.url)
        const query = new URL(request.url).searchParams
        const pagina = Number(query.get('pagina') ?? '1')
        const porPagina = Number(query.get('porPagina') ?? '20')
        if (porPagina === 50 && pagina === 1) {
          return HttpResponse.json({
            centinelas: Array.from({ length: 50 }, (_, indice) => ({
              id: `cen-${indice + 1}`,
              nombre: `Centinela ${indice + 1}`,
              estado: 'disponible',
              estadoCambiadoEn: '2026-12-20T12:00:00Z',
              equipo: null,
            })),
            pagina: 1,
            porPagina: 50,
            total: 51,
          })
        }
        return HttpResponse.json({
          centinelas: [
            {
              id: 'cen-51',
              nombre: 'Centinela 51',
              estado: 'en_rondin',
              estadoCambiadoEn: '2026-12-21T12:00:00Z',
              equipo: { id: 'eq-51', modelo: 'Ranger X2', numeroSerie: 'CEN-051' },
            },
          ],
          pagina,
          porPagina,
          total: 51,
        })
      }),
    )

    const paginaUno = await listarCentinelas('f-1', { pagina: 2, porPagina: 20 })
    const todos = await listarTodosLosCentinelas('f-1')

    expect(paginaUno.centinelas[0]?.estado).toBe('en_rondin')
    expect(paginaUno.centinelas[0]?.equipo?.numeroSerie).toBe('CEN-051')
    expect(todos).toHaveLength(51)
    expect(todos[0]?.equipo).toBeNull()
    expect(urls).toEqual([
      `${baseUrl}/empresa/fraccionamientos/f-1/centinelas?pagina=2&porPagina=20`,
      `${baseUrl}/empresa/fraccionamientos/f-1/centinelas?pagina=1&porPagina=50`,
      `${baseUrl}/empresa/fraccionamientos/f-1/centinelas?pagina=2&porPagina=50`,
    ])
  })

  it('da de alta y da de baja un Centinela y rechaza caracteres bidireccionales en el nombre', async () => {
    let cuerpoAlta: unknown
    let cuerpoBaja: unknown

    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/centinelas`, async ({ request }) => {
        cuerpoAlta = await request.json()
        return HttpResponse.json(
          {
            id: 'cen-1',
            nombre: 'Alfa 1',
            estado: 'fuera_de_servicio',
            estadoCambiadoEn: '2026-12-29T12:00:00Z',
            equipo: { id: 'eq-1', modelo: 'Ranger X2', numeroSerie: 'CEN-001' },
          },
          { status: 201 },
        )
      }),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/centinelas/cen-1/baja`, async ({ request }) => {
        cuerpoBaja = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )

    const creado = await darDeAltaCentinela('f-1', {
      equipoId: 'eq-1',
      nombre: '  Alfa 1  ',
      codigo: '123456',
    })
    await darDeBajaCentinela('f-1', 'cen-1', { codigo: '654321' })

    expect(cuerpoAlta).toEqual({ equipoId: 'eq-1', nombre: 'Alfa 1', codigo: '123456' })
    expect(cuerpoBaja).toEqual({ codigo: '654321' })
    expect(creado.estado).toBe('fuera_de_servicio')

    const conBidi = esquemaAltaCentinela.safeParse({
      equipoId: 'eq-1',
      nombre: 'Alfa\u202E1',
      codigo: '123456',
    })
    expect(conBidi.success).toBe(false)
    const largo = esquemaAltaCentinela.safeParse({
      equipoId: 'eq-1',
      nombre: 'A'.repeat(61),
      codigo: '123456',
    })
    expect(largo.success).toBe(false)
  })
})
