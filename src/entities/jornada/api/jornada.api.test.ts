import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'

import {
  construirMapaCasetasVisibles,
  contarDiasRango,
  esFechaValida,
  formatearHoraFinHueco,
  formatearMinutos,
  sumarDiasFecha,
} from '../utils/fechas-y-nombres'
import {
  guardarLimitesJornada,
  listarAsistencia,
  obtenerCoberturaFraccionamiento,
  obtenerLimitesJornada,
} from './jornada.api'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

describe('jornada.api', () => {
  it('consulta asistencia paginada por fraccionamiento y rango de fechas', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/asistencia`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({
          filas: [
            {
              fraccionamientoId: 'f-1',
              casetaId: 'c-1',
              guardiaEmpresaId: null,
              estado: 'asistio',
              turnoProgramado: {
                id: 'tp-1',
                inicio: '2026-12-23T13:00:00Z',
                fin: '2026-12-24T01:00:00Z',
                seProgramoDespuesDeEmpezar: false,
              },
              turnosReales: [
                {
                  id: 'tr-1',
                  guardiaId: 'g-1',
                  iniciadoEn: '2026-12-23T13:05:00Z',
                  terminadoEn: '2026-12-24T01:02:00Z',
                  recibidoEn: '2026-12-23T13:05:10Z',
                  esHoraInformadaPorLaTablet: false,
                },
              ],
              esHoraInformadaPorLaTablet: false,
              debeRevisarse: false,
              retardoMinutos: 5,
              minutosTrabajados: 717,
              minutosCubiertos: 715,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        })
      }),
    )

    const resultado = await listarAsistencia({
      pagina: 1,
      fraccionamientoId: 'f-1',
      desde: '2026-12-17',
      hasta: '2026-12-23',
    })

    expect(urlRecibida).toBe(
      `${baseUrl}/empresa/asistencia?pagina=1&porPagina=20&fraccionamientoId=f-1&desde=2026-12-17&hasta=2026-12-23`,
    )
    expect(resultado.filas[0]?.estado).toBe('asistio')
    expect(resultado.filas[0]?.guardiaEmpresaId).toBeNull()
  })

  it('rechaza un estado de asistencia fuera del contrato', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/asistencia`, () =>
        HttpResponse.json({
          filas: [
            {
              fraccionamientoId: 'f-1',
              casetaId: 'c-1',
              guardiaEmpresaId: null,
              estado: 'desconocido',
              turnoProgramado: null,
              turnosReales: [],
              esHoraInformadaPorLaTablet: false,
              debeRevisarse: false,
              retardoMinutos: null,
              minutosTrabajados: 0,
              minutosCubiertos: 0,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
    )

    await expect(
      listarAsistencia({
        pagina: 1,
        fraccionamientoId: 'f-1',
        desde: '2026-12-17',
        hasta: '2026-12-23',
      }),
    ).rejects.toThrow()
  })

  it('obtiene los límites de jornada, devuelve null en 404 no-encontrado y falla en 500', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/limites-jornada/2026`, () =>
        HttpResponse.json({
          anio: 2026,
          jornadaSemanalHoras: 48,
          horasExtraSemanalesHoras: 9,
          capturadoEn: '2026-01-10T18:00:00Z',
        }),
      ),
      http.get(`${baseUrl}/empresa/limites-jornada/2027`, () => problemHttpResponse(404, 'no-encontrado')),
      http.get(`${baseUrl}/empresa/limites-jornada/2028`, () => problemHttpResponse(500, 'error-interno')),
    )

    const encontrados = await obtenerLimitesJornada(2026)
    expect(encontrados).toEqual({
      anio: 2026,
      jornadaSemanalHoras: 48,
      horasExtraSemanalesHoras: 9,
      capturadoEn: '2026-01-10T18:00:00Z',
    })

    await expect(obtenerLimitesJornada(2027)).resolves.toBeNull()
    await expect(obtenerLimitesJornada(2028)).rejects.toThrow()
  })

  it('guarda los límites de jornada con PUT enviando decimales sin código', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.put(`${baseUrl}/empresa/limites-jornada/2026`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json({
          anio: 2026,
          jornadaSemanalHoras: 44.5,
          horasExtraSemanalesHoras: 9.5,
          capturadoEn: '2026-12-23T18:00:00Z',
        })
      }),
    )

    const respuesta = await guardarLimitesJornada(2026, {
      jornadaSemanalHoras: '44.5',
      horasExtraSemanalesHoras: '9.5',
    })

    expect(cuerpoRecibido).toEqual({
      jornadaSemanalHoras: 44.5,
      horasExtraSemanalesHoras: 9.5,
    })
    expect(respuesta.jornadaSemanalHoras).toBe(44.5)
  })

  it('consulta la cobertura del fraccionamiento por rango de fechas', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/cobertura`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({
          zonaHoraria: 'America/Tijuana',
          dias: [
            {
              casetaId: 'c-1',
              fecha: '2026-12-17',
              huecos: [
                {
                  desde: '2026-12-18T03:00:00Z',
                  hasta: '2026-12-18T08:00:00Z',
                },
              ],
            },
          ],
        })
      }),
    )

    const cobertura = await obtenerCoberturaFraccionamiento({
      fraccionamientoId: 'f-1',
      desde: '2026-12-17',
      hasta: '2026-12-23',
    })

    expect(urlRecibida).toBe(
      `${baseUrl}/empresa/fraccionamientos/f-1/cobertura?desde=2026-12-17&hasta=2026-12-23`,
    )
    expect(cobertura.zonaHoraria).toBe('America/Tijuana')
    expect(cobertura.dias).toHaveLength(1)
  })
})

describe('utilidades de jornada', () => {
  it('formatea minutos como horas y minutos', () => {
    expect(formatearMinutos(0)).toBe('0 min')
    expect(formatearMinutos(45)).toBe('45 min')
    expect(formatearMinutos(60)).toBe('1 h')
    expect(formatearMinutos(95)).toBe('1 h 35 min')
  })

  it('muestra 24:00 cuando un hueco termina a la medianoche del día siguiente', () => {
    // 2026-12-18T06:00:00Z es 2026-12-18 00:00 en America/Mexico_City (UTC-6).
    expect(formatearHoraFinHueco('2026-12-18T06:00:00Z', '2026-12-17', 'America/Mexico_City')).toBe('24:00')
    expect(formatearHoraFinHueco('2026-12-18T01:00:00Z', '2026-12-17', 'America/Mexico_City')).toBe('19:00')
  })

  it('maneja fechas calendario y conteo de días sin desfase de zona horaria', () => {
    expect(esFechaValida('2026-02-29')).toBe(false)
    expect(esFechaValida('2026-12-23')).toBe(true)
    expect(sumarDiasFecha('2026-12-17', 6)).toBe('2026-12-23')
    expect(contarDiasRango('2026-12-17', '2026-12-23')).toBe(7)
  })

  it('numera casetas desconocidas de forma estable sin exponer ids', () => {
    const conocidas = new Map([['c-1', 'Caseta Norte']])
    const mapa = construirMapaCasetasVisibles(
      ['c-1', 'c-2', 'c-3', 'c-2'],
      conocidas,
      (numero) => `Caseta ${numero}`,
    )

    expect(mapa.get('c-1')).toBe('Caseta Norte')
    expect(mapa.get('c-2')).toBe('Caseta 1')
    expect(mapa.get('c-3')).toBe('Caseta 2')
  })
})
