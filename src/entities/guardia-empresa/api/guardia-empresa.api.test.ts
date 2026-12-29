import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'

import { telefonoGuardiaParaEditar } from '../types'
import {
  actualizarGuardiaEmpresa,
  asignarGuardiaPlantilla,
  construirCambioGuardiaEmpresa,
  darDeAltaGuardiaEmpresa,
  darDeBajaGuardiaEmpresa,
  enlazarGuardiaPlantilla,
  listarGuardiasEmpresa,
  listarGuardiasFraccionamiento,
  listarRetirosGuardia,
  obtenerFichaGuardiaEmpresa,
  obtenerGuardiaFraccionamiento,
  restablecerPinGuardia,
  terminarAsignacionGuardia,
} from './guardia-empresa.api'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

describe('guardia-empresa.api', () => {
  it('lista los retiros de guardias paginados y valida el motivo', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/retiros-guardia`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({
          retiros: [
            {
              id: 'ret-1',
              fraccionamientoId: 'f-1',
              guardiaId: 'g-1',
              motivo: 'ausencias',
              detalle: 'No se presentó en tres turnos.',
              retiradoEn: '2026-12-10T18:30:00Z',
            },
          ],
          pagina: 2,
          porPagina: 20,
          total: 21,
        })
      }),
    )

    const resultado = await listarRetirosGuardia({ pagina: 2 })

    expect(urlRecibida).toBe(`${baseUrl}/empresa/retiros-guardia?pagina=2&porPagina=20`)
    expect(resultado.retiros[0]?.motivo).toBe('ausencias')
  })

  it('lista los guardias vigentes de un fraccionamiento', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/guardias`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({
          guardias: [
            {
              id: 'g-1',
              nombre: 'Pedro López',
              tieneCuenta: true,
              estaVigente: true,
              creadoEn: '2026-08-01T14:00:00Z',
              estaEnLaPlantilla: true,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        })
      }),
    )

    const resultado = await listarGuardiasFraccionamiento('f-1', { pagina: 1 })

    expect(urlRecibida).toBe(`${baseUrl}/empresa/fraccionamientos/f-1/guardias?pagina=1&porPagina=20`)
    expect(resultado.guardias[0]?.estaEnLaPlantilla).toBe(true)
  })

  it('obtiene la ficha de un guardia sin PIN', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/guardias/g-1`, () =>
        HttpResponse.json({
          id: 'g-1',
          nombre: 'Pedro López',
          tieneCuenta: false,
          estaVigente: false,
          creadoEn: '2026-08-01T14:00:00Z',
          estaEnLaPlantilla: false,
        }),
      ),
    )

    const ficha = await obtenerGuardiaFraccionamiento('f-1', 'g-1')

    expect(ficha).toEqual({
      id: 'g-1',
      nombre: 'Pedro López',
      tieneCuenta: false,
      estaVigente: false,
      creadoEn: '2026-08-01T14:00:00Z',
      estaEnLaPlantilla: false,
    })
  })

  it('restablece el PIN de un guardia enviando el código', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/guardias/g-1/restablecer-pin`,
        async ({ request }) => {
          cuerpoRecibido = await request.json()
          return HttpResponse.json({
            id: 'g-1',
            nombre: 'Pedro López',
            tieneCuenta: true,
            estaVigente: true,
            creadoEn: '2026-08-01T14:00:00Z',
            pin: '482910',
          })
        },
      ),
    )

    const respuesta = await restablecerPinGuardia('f-1', 'g-1', { codigo: '123456' })

    expect(cuerpoRecibido).toEqual({ codigo: '123456' })
    expect(respuesta.pin).toBe('482910')
  })

  it('rechaza un motivo de retiro fuera del contrato', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/retiros-guardia`, () =>
        HttpResponse.json({
          retiros: [
            {
              id: 'ret-1',
              fraccionamientoId: 'f-1',
              guardiaId: 'g-1',
              motivo: 'invalido',
              detalle: 'Detalle.',
              retiradoEn: '2026-12-10T18:30:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
    )

    await expect(listarRetirosGuardia({ pagina: 1 })).rejects.toThrow()
  })

  it('asigna un guardia de plantilla y devuelve el PIN único con avisos cuando empieza hoy', async () => {
    const cuerpos: unknown[] = []
    server.use(
      http.post(`${baseUrl}/empresa/guardias/ge-1/asignaciones`, async ({ request }) => {
        const body = (await request.json()) as { fin?: string }
        cuerpos.push(body)
        if (!body.fin) {
          return HttpResponse.json(
            {
              id: 'asig-1',
              fraccionamientoId: 'f-1',
              guardiaId: 'g-1',
              inicio: '2026-12-29',
              fin: null,
              terminadaEn: null,
              comoTermino: null,
              avisos: [
                {
                  codigo: 'retirado-antes-por-la-administracion',
                  texto: 'La administración retiró a este guardia anteriormente.',
                },
              ],
              pin: '739104',
            },
            { status: 201 },
          )
        }
        return HttpResponse.json(
          {
            id: 'asig-2',
            fraccionamientoId: 'f-1',
            guardiaId: null,
            inicio: '2027-01-05',
            fin: body.fin,
            terminadaEn: null,
            comoTermino: null,
            avisos: [],
          },
          { status: 201 },
        )
      }),
    )

    const inmediata = await asignarGuardiaPlantilla('ge-1', {
      fraccionamientoId: 'f-1',
      inicio: '2026-12-29',
      fin: '',
      codigo: '123456',
    })
    const futura = await asignarGuardiaPlantilla('ge-1', {
      fraccionamientoId: 'f-1',
      inicio: '2027-01-05',
      fin: '2027-01-31',
      codigo: '654321',
    })

    expect(cuerpos).toEqual([
      { codigo: '123456', fraccionamientoId: 'f-1', inicio: '2026-12-29' },
      { codigo: '654321', fraccionamientoId: 'f-1', inicio: '2027-01-05', fin: '2027-01-31' },
    ])
    expect(inmediata.pin).toBe('739104')
    expect(inmediata.avisos[0]?.codigo).toBe('retirado-antes-por-la-administracion')
    expect(futura.pin).toBeUndefined()
    expect(futura.guardiaId).toBeNull()
  })

  it('termina una asignación con código y acepta 204 sin cuerpo', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/guardias/ge-1/asignaciones/asig-1/fin`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await expect(terminarAsignacionGuardia('ge-1', 'asig-1', { codigo: '112233' })).resolves.toBeUndefined()
    expect(cuerpoRecibido).toEqual({ codigo: '112233' })
  })

  it('enlaza un guardia existente y valida los avisos', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/guardias/ge-1/enlace`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json(
          {
            id: 'asig-3',
            fraccionamientoId: 'f-1',
            guardiaId: 'g-9',
            inicio: '2026-12-29',
            fin: null,
            terminadaEn: null,
            comoTermino: null,
            avisos: [
              {
                codigo: 'retirado-antes-por-la-administracion',
                texto: 'Aviso previo.',
              },
            ],
          },
          { status: 201 },
        )
      }),
    )

    const resultado = await enlazarGuardiaPlantilla('ge-1', {
      fraccionamientoId: 'f-1',
      guardiaId: 'g-9',
      codigo: '445566',
    })

    expect(cuerpoRecibido).toEqual({ codigo: '445566', fraccionamientoId: 'f-1', guardiaId: 'g-9' })
    expect(resultado.guardiaId).toBe('g-9')
    expect(resultado.avisos).toHaveLength(1)
  })

  it('rechaza valores de comoTermino fuera del contrato', async () => {
    server.use(
      http.post(`${baseUrl}/empresa/guardias/ge-1/enlace`, () =>
        HttpResponse.json(
          {
            id: 'asig-3',
            fraccionamientoId: 'f-1',
            guardiaId: 'g-9',
            inicio: '2026-12-29',
            fin: null,
            terminadaEn: null,
            comoTermino: 'otro_no_valido',
            avisos: [],
          },
          { status: 201 },
        ),
      ),
    )

    await expect(
      enlazarGuardiaPlantilla('ge-1', { fraccionamientoId: 'f-1', guardiaId: 'g-9', codigo: '445566' }),
    ).rejects.toThrow()
  })

  it('lista la plantilla de guardias enviando los filtros declarados', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/guardias`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({
          guardias: [
            {
              id: 'ge-1',
              numeroEmpleado: 'IG-0142',
              nombre: 'José Luis Hernández',
              tieneCuenta: false,
              estado: 'asignado',
              fechaAltaLaboral: '2026-01-15',
              fechaBajaLaboral: null,
              asignacionesVigentes: 2,
            },
          ],
          pagina: 2,
          porPagina: 20,
          total: 25,
        })
      }),
    )

    const resultado = await listarGuardiasEmpresa({
      pagina: 2,
      estado: 'asignado',
      fraccionamientoId: 'f-1',
      numeroEmpleado: ' IG-0142 ',
    })

    const url = new URL(urlRecibida)
    expect(url.pathname).toBe('/api/v1/empresa/guardias')
    expect(url.searchParams.get('pagina')).toBe('2')
    expect(url.searchParams.get('porPagina')).toBe('20')
    expect(url.searchParams.get('estado')).toBe('asignado')
    expect(url.searchParams.get('fraccionamientoId')).toBe('f-1')
    expect(url.searchParams.get('numeroEmpleado')).toBe('IG-0142')
    expect(resultado.guardias[0]?.asignacionesVigentes).toBe(2)
  })

  it('da de alta un guardia en la plantilla con CURP en mayúsculas y omite aceptación vacía', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/guardias`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json(
          {
            id: 'ge-2',
            numeroEmpleado: 'IG-0200',
            nombre: 'Laura Méndez',
            tieneCuenta: false,
            estado: 'sin_asignar',
            fechaAltaLaboral: '2026-12-01',
            fechaBajaLaboral: null,
            telefono: '+525512345678',
            curp: 'MELG••••••••••••09',
            avisoCurp: null,
            puesto: 'Guardia de caseta',
            fechaAceptacionRegistro: null,
            asignaciones: [],
          },
          { status: 201 },
        )
      }),
    )

    const ficha = await darDeAltaGuardiaEmpresa({
      numeroEmpleado: ' IG-0200 ',
      nombre: ' Laura Méndez ',
      telefono: ' 5512345678 ',
      fechaAltaLaboral: '2026-12-01',
      curp: 'melg900101mplrnr09',
      puesto: ' Guardia de caseta ',
      fechaAceptacionRegistro: '',
      codigo: '123456',
    })

    expect(cuerpoRecibido).toEqual({
      codigo: '123456',
      numeroEmpleado: 'IG-0200',
      nombre: 'Laura Méndez',
      telefono: '+525512345678',
      fechaAltaLaboral: '2026-12-01',
      curp: 'MELG900101MPLRNR09',
      puesto: 'Guardia de caseta',
    })
    expect(ficha.curp).toBe('MELG••••••••••••09')
  })

  it('construye cambio mínimo sin enviar CURP vacía ni nombre/teléfono cuando tiene cuenta', () => {
    const fichaConCuenta = {
      id: 'ge-3',
      numeroEmpleado: 'IG-0300',
      nombre: 'Carlos Soto',
      tieneCuenta: true,
      estado: 'asignado' as const,
      fechaAltaLaboral: '2026-01-10',
      fechaBajaLaboral: null,
      telefono: null,
      curp: 'SOTC••••••••••••01',
      avisoCurp: null,
      puesto: 'Guardia',
      fechaAceptacionRegistro: null,
      asignaciones: [],
    }

    expect(
      construirCambioGuardiaEmpresa(fichaConCuenta, {
        nombre: 'Otro nombre',
        telefono: '+525500000000',
        fechaAltaLaboral: '2026-01-10',
        curp: '',
        puesto: 'Guardia',
        fechaAceptacionRegistro: '',
        codigo: '123456',
      }),
    ).toBeNull()

    expect(
      construirCambioGuardiaEmpresa(fichaConCuenta, {
        nombre: 'Otro nombre',
        telefono: '+525500000000',
        fechaAltaLaboral: '2026-01-10',
        curp: '',
        puesto: 'Supervisor',
        fechaAceptacionRegistro: '2026-12-20',
        codigo: '123456',
      }),
    ).toEqual({
      puesto: 'Supervisor',
      fechaAceptacionRegistro: '2026-12-20',
    })
  })

  it('el teléfono se edita con 10 dígitos: solo se envía si cambió y siempre con +52', () => {
    const ficha = {
      id: 'ge-5',
      numeroEmpleado: 'IG-0500',
      nombre: 'Rosa Luna',
      tieneCuenta: false,
      estado: 'sin_asignar' as const,
      fechaAltaLaboral: '2026-01-10',
      fechaBajaLaboral: null,
      telefono: '+525598765432',
      curp: 'LUNR••••••••••••01',
      avisoCurp: null,
      puesto: 'Guardia',
      fechaAceptacionRegistro: null,
      asignaciones: [],
    }
    const datos = {
      nombre: 'Rosa Luna',
      telefono: telefonoGuardiaParaEditar(ficha.telefono),
      fechaAltaLaboral: '2026-01-10',
      curp: '',
      puesto: 'Guardia',
      fechaAceptacionRegistro: '',
      codigo: '123456',
    }

    expect(datos.telefono).toBe('5598765432')
    expect(construirCambioGuardiaEmpresa(ficha, datos)).toBeNull()
    expect(construirCambioGuardiaEmpresa(ficha, { ...datos, telefono: '5512345678' })).toEqual({
      telefono: '+525512345678',
    })
  })

  it('obtiene ficha, edita y da de baja devolviendo fraccionamientos pendientes', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/guardias/ge-4`, () =>
        HttpResponse.json({
          id: 'ge-4',
          numeroEmpleado: 'IG-0400',
          nombre: 'Sofía Castro',
          tieneCuenta: false,
          estado: 'baja_incompleta',
          fechaAltaLaboral: '2026-02-01',
          fechaBajaLaboral: '2026-12-28',
          telefono: '+525598765432',
          curp: null,
          avisoCurp: 'Capture de nuevo la CURP de este guardia para completar su ficha.',
          puesto: 'Guardia',
          fechaAceptacionRegistro: null,
          asignaciones: [],
        }),
      ),
      http.patch(`${baseUrl}/empresa/guardias/ge-4`, () =>
        HttpResponse.json({
          id: 'ge-4',
          numeroEmpleado: 'IG-0400',
          nombre: 'Sofía Castro',
          tieneCuenta: false,
          estado: 'baja_incompleta',
          fechaAltaLaboral: '2026-02-01',
          fechaBajaLaboral: '2026-12-28',
          telefono: '+525598765432',
          curp: null,
          avisoCurp: 'Capture de nuevo la CURP de este guardia para completar su ficha.',
          puesto: 'Jefa de caseta',
          fechaAceptacionRegistro: null,
          asignaciones: [],
          fraccionamientosPendientes: ['f-1'],
        }),
      ),
      http.post(`${baseUrl}/empresa/guardias/ge-4/baja`, () =>
        HttpResponse.json({
          id: 'ge-4',
          numeroEmpleado: 'IG-0400',
          nombre: 'Sofía Castro',
          tieneCuenta: false,
          estado: 'baja_incompleta',
          fechaAltaLaboral: '2026-02-01',
          fechaBajaLaboral: '2026-12-28',
          telefono: '+525598765432',
          curp: null,
          avisoCurp: 'Capture de nuevo la CURP de este guardia para completar su ficha.',
          puesto: 'Jefa de caseta',
          fechaAceptacionRegistro: null,
          asignaciones: [],
          fraccionamientosPendientes: ['f-1'],
        }),
      ),
    )

    const ficha = await obtenerFichaGuardiaEmpresa('ge-4')
    expect(ficha.estado).toBe('baja_incompleta')
    expect(ficha.curp).toBeNull()

    const editado = await actualizarGuardiaEmpresa('ge-4', { codigo: '123456', puesto: 'Jefa de caseta' })
    expect(editado.fraccionamientosPendientes).toEqual(['f-1'])

    const baja = await darDeBajaGuardiaEmpresa('ge-4', { codigo: '654321' })
    expect(baja.fraccionamientosPendientes).toEqual(['f-1'])
  })
})
