import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'

import {
  actualizarPermiteGuardiasPropios,
  cambiarContratoFraccionamiento,
  darDeAltaAdministrador,
  darDeBajaAdministrador,
  darDeBajaFraccionamiento,
  desconectarEquipoFraccionamiento,
  listarEquiposFraccionamiento,
  listarFraccionamientos,
  obtenerFichaFraccionamiento,
  reactivarFraccionamiento,
} from './fraccionamientos-empresa.api'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

describe('fraccionamientos-empresa.api', () => {
  it('lista fraccionamientos paginados y acepta cliente nulo', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({
          fraccionamientos: [
            {
              id: 'f-1',
              nombre: 'Altavista',
              municipio: 'Puebla',
              estaActivo: true,
              creadoEn: '2026-10-01T15:00:00Z',
              administradoresVigentes: 0,
              cliente: null,
            },
          ],
          pagina: 2,
          porPagina: 20,
          total: 25,
        })
      }),
    )

    const resultado = await listarFraccionamientos({ pagina: 2 })

    expect(urlRecibida).toBe(`${baseUrl}/empresa/fraccionamientos?pagina=2&porPagina=20`)
    expect(resultado.fraccionamientos[0]?.cliente).toBeNull()
    expect(resultado.total).toBe(25)
  })

  it('obtiene la ficha de un fraccionamiento con domicilio y administradores', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () =>
        HttpResponse.json({
          fraccionamiento: {
            id: 'f-1',
            nombre: 'Altavista',
            domicilio: {
              calle: 'Av. Reforma',
              numeroExterior: '100',
              numeroInterior: null,
              colonia: 'Centro',
              codigoPostal: '72000',
              municipio: 'Puebla',
              entidadFederativaClave: '21',
            },
            zonaHoraria: 'America/Mexico_City',
            estaActivo: true,
            creadoEn: '2026-10-01T15:00:00Z',
            actualizadoEn: '2026-10-02T15:00:00Z',
            tienePerimetro: false,
            permiteGuardiasPropios: false,
          },
          cliente: { clienteId: 'c-1', razonSocial: 'Grupo Altavista' },
          administradores: [
            {
              id: 'a-1',
              nombre: null,
              correo: 'admin@altavista.mx',
              puedeGestionarListaRestringida: true,
              tieneDobleFactor: false,
              desde: '2026-10-03T18:00:00Z',
            },
          ],
        }),
      ),
    )

    const ficha = await obtenerFichaFraccionamiento('f-1')

    expect(ficha.fraccionamiento.tienePerimetro).toBe(false)
    expect(ficha.administradores[0]?.nombre).toBeNull()
  })

  it('da de alta un administrador enviando el teléfono con prefijo +52', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/administradores`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json({ id: 'a-2', correoEnviado: false }, { status: 201 })
      }),
    )

    const respuesta = await darDeAltaAdministrador('f-1', {
      nombre: '  Laura Méndez  ',
      correo: '  laura@altavista.mx ',
      telefono: '2221234567',
      puedeGestionarListaRestringida: false,
      codigo: '123456',
    })

    expect(cuerpoRecibido).toEqual({
      codigo: '123456',
      nombre: 'Laura Méndez',
      correo: 'laura@altavista.mx',
      telefono: '+522221234567',
      puedeGestionarListaRestringida: false,
    })
    expect(respuesta).toEqual({ id: 'a-2', correoEnviado: false })
  })

  it('da de baja un administrador con motivo y código', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/administradores/a-1/baja`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await darDeBajaAdministrador('f-1', 'a-1', {
      clave: 'a_pedido_del_cliente',
      texto: '  El cliente solicitó el cambio.  ',
      codigo: '654321',
    })

    expect(cuerpoRecibido).toEqual({
      codigo: '654321',
      motivo: { clave: 'a_pedido_del_cliente', texto: 'El cliente solicitó el cambio.' },
    })
  })

  it('da de baja y reactiva un fraccionamiento enviando solo el código', async () => {
    let rutaBaja = ''
    let cuerpoBaja: unknown
    let rutaReactivacion = ''
    let cuerpoReactivacion: unknown
    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/baja`, async ({ request }) => {
        rutaBaja = request.url
        cuerpoBaja = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/reactivacion`, async ({ request }) => {
        rutaReactivacion = request.url
        cuerpoReactivacion = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await darDeBajaFraccionamiento('f-1', { codigo: '111222' })
    await reactivarFraccionamiento('f-1', { codigo: '333444' })

    expect(rutaBaja).toBe(`${baseUrl}/empresa/fraccionamientos/f-1/baja`)
    expect(cuerpoBaja).toEqual({ codigo: '111222' })
    expect(rutaReactivacion).toBe(`${baseUrl}/empresa/fraccionamientos/f-1/reactivacion`)
    expect(cuerpoReactivacion).toEqual({ codigo: '333444' })
  })

  it('lista equipos del fraccionamiento paginados y valida modalidades nulas', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/equipos`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({
          equipos: [
            {
              id: 'e-1',
              tipo: 'controlador',
              modelo: 'ZK-C3',
              numeroSerie: 'SN-100',
              modalidad: null,
              estado: 'asignado',
              fechaDeEntrega: null,
              estaPorRecuperar: true,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        })
      }),
    )

    const respuesta = await listarEquiposFraccionamiento('f-1', { pagina: 1 })

    expect(urlRecibida).toBe(`${baseUrl}/empresa/fraccionamientos/f-1/equipos?pagina=1&porPagina=20`)
    expect(respuesta.equipos[0]?.estaPorRecuperar).toBe(true)
    expect(respuesta.equipos[0]?.modalidad).toBeNull()
  })

  it('desconecta un equipo omitiendo tabletId si está vacío y enviándolo cuando se elige', async () => {
    const cuerpos: unknown[] = []
    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/equipos/e-1/desconexion`, async ({ request }) => {
        cuerpos.push(await request.json())
        return new HttpResponse(null, { status: 204 })
      }),
    )

    await desconectarEquipoFraccionamiento('f-1', 'e-1', { codigo: '123456', tabletId: '' })
    await desconectarEquipoFraccionamiento('f-1', 'e-1', { codigo: '654321', tabletId: 't-9' })

    expect(cuerpos).toEqual([{ codigo: '123456' }, { codigo: '654321', tabletId: 't-9' }])
  })

  it('cambia el contrato de un fraccionamiento y valida la ficha devuelta', async () => {
    let rutaRecibida = ''
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/cambio-contrato`, async ({ request }) => {
        rutaRecibida = request.url
        cuerpoRecibido = await request.json()
        return HttpResponse.json({
          fraccionamiento: {
            id: 'f-1',
            nombre: 'Altavista',
            domicilio: {
              calle: 'Av. Reforma',
              numeroExterior: '100',
              numeroInterior: null,
              colonia: 'Centro',
              codigoPostal: '72000',
              municipio: 'Puebla',
              entidadFederativaClave: '21',
            },
            zonaHoraria: 'America/Mexico_City',
            estaActivo: true,
            creadoEn: '2026-10-01T15:00:00Z',
            actualizadoEn: '2026-12-23T15:00:00Z',
            tienePerimetro: false,
            permiteGuardiasPropios: false,
          },
          cliente: { clienteId: 'cli-2', razonSocial: 'Grupo Nuevo' },
          administradores: [],
        })
      }),
    )

    const ficha = await cambiarContratoFraccionamiento('f-1', {
      contratoId: 'con-9',
      codigo: '123456',
    })

    expect(rutaRecibida).toBe(`${baseUrl}/empresa/fraccionamientos/f-1/cambio-contrato`)
    expect(cuerpoRecibido).toEqual({ codigo: '123456', contratoId: 'con-9' })
    expect(ficha.cliente).toEqual({ clienteId: 'cli-2', razonSocial: 'Grupo Nuevo' })
    expect(ficha.fraccionamiento.permiteGuardiasPropios).toBe(false)
  })

  it('rechaza la ficha si falta permiteGuardiasPropios', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () =>
        HttpResponse.json({
          fraccionamiento: {
            id: 'f-1',
            nombre: 'Altavista',
            domicilio: {
              calle: 'Av. Reforma',
              numeroExterior: '100',
              numeroInterior: null,
              colonia: 'Centro',
              codigoPostal: '72000',
              municipio: 'Puebla',
              entidadFederativaClave: '21',
            },
            zonaHoraria: 'America/Mexico_City',
            estaActivo: true,
            creadoEn: '2026-10-01T15:00:00Z',
            actualizadoEn: '2026-10-02T15:00:00Z',
            tienePerimetro: false,
          },
          cliente: null,
          administradores: [],
        }),
      ),
    )

    await expect(obtenerFichaFraccionamiento('f-1')).rejects.toThrow()
  })

  it('actualiza permiteGuardiasPropios con PATCH estricto y valida el booleano devuelto', async () => {
    let metodo = ''
    let ruta = ''
    let cuerpo: unknown
    server.use(
      http.patch(`${baseUrl}/empresa/fraccionamientos/f-1`, async ({ request }) => {
        metodo = request.method
        ruta = request.url
        cuerpo = await request.json()
        return HttpResponse.json({
          fraccionamiento: {
            id: 'f-1',
            nombre: 'Altavista',
            domicilio: {
              calle: 'Av. Reforma',
              numeroExterior: '100',
              numeroInterior: null,
              colonia: 'Centro',
              codigoPostal: '72000',
              municipio: 'Puebla',
              entidadFederativaClave: '21',
            },
            zonaHoraria: 'America/Mexico_City',
            estaActivo: true,
            creadoEn: '2026-10-01T15:00:00Z',
            actualizadoEn: '2026-12-29T15:00:00Z',
            tienePerimetro: true,
            permiteGuardiasPropios: true,
          },
          cliente: null,
          administradores: [],
        })
      }),
    )

    const ficha = await actualizarPermiteGuardiasPropios('f-1', {
      codigo: '654321',
      permiteGuardiasPropios: true,
    })

    expect(metodo).toBe('PATCH')
    expect(ruta).toBe(`${baseUrl}/empresa/fraccionamientos/f-1`)
    expect(cuerpo).toEqual({ codigo: '654321', permiteGuardiasPropios: true })
    expect(ficha.fraccionamiento.permiteGuardiasPropios).toBe(true)
  })

  it('rechaza si permiteGuardiasPropios no es booleano', async () => {
    server.use(
      http.patch(`${baseUrl}/empresa/fraccionamientos/f-1`, () =>
        HttpResponse.json({
          fraccionamiento: {
            id: 'f-1',
            nombre: 'Altavista',
            domicilio: {
              calle: 'Av. Reforma',
              numeroExterior: '100',
              numeroInterior: null,
              colonia: 'Centro',
              codigoPostal: '72000',
              municipio: 'Puebla',
              entidadFederativaClave: '21',
            },
            zonaHoraria: 'America/Mexico_City',
            estaActivo: true,
            creadoEn: '2026-10-01T15:00:00Z',
            actualizadoEn: '2026-12-29T15:00:00Z',
            tienePerimetro: true,
            permiteGuardiasPropios: 'si',
          },
          cliente: null,
          administradores: [],
        }),
      ),
    )

    await expect(
      actualizarPermiteGuardiasPropios('f-1', { codigo: '123456', permiteGuardiasPropios: true }),
    ).rejects.toThrow()
  })
})
