import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'

import { contratoEstaVigente, estadoDelContrato } from '../utils/contratos'
import {
  actualizarCliente,
  actualizarContrato,
  construirCambioCliente,
  construirCambioContrato,
  darDeAltaCliente,
  darDeAltaContrato,
  darDeAltaFraccionamientoContrato,
  darDeBajaCliente,
  listarClientes,
  listarContratosCliente,
  listarTodosLosClientes,
  obtenerFichaCliente,
  reactivarCliente,
} from './cliente.api'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

const CLIENTE_EJEMPLO = {
  id: 'cli-1',
  razonSocial: 'Administradora Valle, S.A. de C.V.',
  rfc: 'AVA180412K21',
  tipo: 'empresa_administradora' as const,
  contacto: {
    nombre: 'Mariana Treviño',
    correo: 'mariana@valle.mx',
    telefono: '+525512345678',
  },
  domicilioFiscal: 'Av. Reforma 100, Col. Centro, Puebla',
  estado: 'activo' as const,
  creadoEn: '2026-10-01T15:00:00Z',
}

const CONTRATO_EJEMPLO = {
  id: 'con-1',
  clienteId: 'cli-1',
  plan: {
    planId: 'plan-1',
    precioPactadoEnCentavos: 485000,
    maximoVigenteDesde: '2026-10-01',
    precioDesdeElPeriodo: '2026-10',
  },
  paquetes: [{ paqueteId: 'paq-1', precioPactadoEnCentavos: 120000 }],
  vigenteDesde: '2026-10-01',
  vigenteHasta: null,
  modalidadDeTablets: 'renta' as const,
  estaAnulado: false,
  estaBajoElMinimoDelPlan: false,
}

describe('cliente.api', () => {
  it('lista clientes paginados', async () => {
    let urlRecibida = ''
    server.use(
      http.get(`${baseUrl}/empresa/clientes`, ({ request }) => {
        urlRecibida = request.url
        return HttpResponse.json({
          clientes: [CLIENTE_EJEMPLO],
          pagina: 2,
          porPagina: 20,
          total: 21,
        })
      }),
    )

    const lista = await listarClientes({ pagina: 2 })

    expect(urlRecibida).toBe(`${baseUrl}/empresa/clientes?pagina=2&porPagina=20`)
    expect(lista.clientes[0]?.razonSocial).toBe(CLIENTE_EJEMPLO.razonSocial)
    expect(lista.total).toBe(21)
  })

  it('da de alta un cliente con RFC en mayúsculas y teléfono +52', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/clientes`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json(CLIENTE_EJEMPLO, { status: 201 })
      }),
    )

    const creado = await darDeAltaCliente({
      razonSocial: '  Administradora Valle, S.A. de C.V. ',
      rfc: ' ava180412k21 ',
      tipo: 'empresa_administradora',
      domicilioFiscal: '  Av. Reforma 100, Col. Centro, Puebla  ',
      contacto: {
        nombre: '  Mariana Treviño ',
        correo: '  mariana@valle.mx ',
        telefono: '5512345678',
      },
      codigo: '123456',
    })

    expect(cuerpoRecibido).toEqual({
      codigo: '123456',
      razonSocial: 'Administradora Valle, S.A. de C.V.',
      rfc: 'AVA180412K21',
      tipo: 'empresa_administradora',
      domicilioFiscal: 'Av. Reforma 100, Col. Centro, Puebla',
      contacto: {
        nombre: 'Mariana Treviño',
        correo: 'mariana@valle.mx',
        telefono: '+525512345678',
      },
    })
    expect(creado.id).toBe('cli-1')
  })

  it('obtiene ficha de cliente con contratos opcionales y lista contratos', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/clientes/cli-1`, () =>
        HttpResponse.json({
          ...CLIENTE_EJEMPLO,
          totalDeFraccionamientos: 3,
        }),
      ),
      http.get(`${baseUrl}/empresa/clientes/cli-1/contratos`, () => HttpResponse.json([CONTRATO_EJEMPLO])),
    )

    const ficha = await obtenerFichaCliente('cli-1')
    const contratos = await listarContratosCliente('cli-1')

    expect(ficha.contratos).toBeUndefined()
    expect(ficha.totalDeFraccionamientos).toBe(3)
    expect(contratos).toHaveLength(1)
    expect(contratos[0]?.plan.precioPactadoEnCentavos).toBe(485000)
  })

  it('envía en PATCH de cliente solo los campos que cambiaron', async () => {
    expect(
      construirCambioCliente(CLIENTE_EJEMPLO, {
        razonSocial: CLIENTE_EJEMPLO.razonSocial,
        rfc: 'ava180412k21',
        tipo: CLIENTE_EJEMPLO.tipo,
        domicilioFiscal: CLIENTE_EJEMPLO.domicilioFiscal,
        contacto: {
          nombre: CLIENTE_EJEMPLO.contacto.nombre,
          correo: CLIENTE_EJEMPLO.contacto.correo,
          telefono: '5512345678',
        },
        codigo: '111222',
      }),
    ).toBeNull()

    let cuerpoRecibido: unknown
    server.use(
      http.patch(`${baseUrl}/empresa/clientes/cli-1`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json({
          ...CLIENTE_EJEMPLO,
          contacto: { ...CLIENTE_EJEMPLO.contacto, nombre: 'Mariana López' },
        })
      }),
    )

    await actualizarCliente('cli-1', CLIENTE_EJEMPLO, {
      razonSocial: CLIENTE_EJEMPLO.razonSocial,
      rfc: CLIENTE_EJEMPLO.rfc,
      tipo: CLIENTE_EJEMPLO.tipo,
      domicilioFiscal: CLIENTE_EJEMPLO.domicilioFiscal,
      contacto: {
        nombre: 'Mariana López',
        correo: CLIENTE_EJEMPLO.contacto.correo,
        telefono: '5512345678',
      },
      codigo: '111222',
    })

    expect(cuerpoRecibido).toEqual({
      codigo: '111222',
      contacto: { nombre: 'Mariana López' },
    })
  })

  it('da de baja y reactiva a un cliente (204)', async () => {
    let motivoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/clientes/cli-1/baja`, async ({ request }) => {
        motivoRecibido = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
      http.post(
        `${baseUrl}/empresa/clientes/cli-1/reactivacion`,
        () => new HttpResponse(null, { status: 204 }),
      ),
    )

    await expect(
      darDeBajaCliente('cli-1', { motivo: 'fin_del_contrato', codigo: '123456' }),
    ).resolves.toBeUndefined()
    expect(motivoRecibido).toEqual({ codigo: '123456', motivo: 'fin_del_contrato' })
    await expect(reactivarCliente('cli-1', { codigo: '999888' })).resolves.toBeUndefined()
  })

  it('da de alta y edita un contrato enviando solo cambios', async () => {
    let cuerpoAlta: unknown
    let cuerpoCambio: unknown
    server.use(
      http.post(`${baseUrl}/empresa/clientes/cli-1/contratos`, async ({ request }) => {
        cuerpoAlta = await request.json()
        return HttpResponse.json(CONTRATO_EJEMPLO, { status: 201 })
      }),
      http.patch(`${baseUrl}/empresa/contratos/con-1`, async ({ request }) => {
        cuerpoCambio = await request.json()
        return HttpResponse.json({ ...CONTRATO_EJEMPLO, vigenteHasta: '2027-10-01' })
      }),
    )

    await darDeAltaContrato('cli-1', {
      planId: 'plan-1',
      paqueteIds: ['paq-1'],
      vigenteDesde: '2026-10-01',
      vigenteHasta: '',
      modalidadDeTablets: 'renta',
      codigo: '123456',
    })

    expect(cuerpoAlta).toEqual({
      codigo: '123456',
      planId: 'plan-1',
      paqueteIds: ['paq-1'],
      vigenteDesde: '2026-10-01',
      modalidadDeTablets: 'renta',
    })

    expect(
      construirCambioContrato(CONTRATO_EJEMPLO, {
        planId: 'plan-1',
        paqueteIds: ['paq-1'],
        vigenteDesde: '2026-10-01',
        vigenteHasta: '',
        modalidadDeTablets: 'renta',
        codigo: '123456',
      }),
    ).toBeNull()

    await actualizarContrato('con-1', CONTRATO_EJEMPLO, {
      planId: 'plan-1',
      paqueteIds: ['paq-1'],
      vigenteDesde: '2026-10-01',
      vigenteHasta: '2027-10-01',
      modalidadDeTablets: 'renta',
      codigo: '654321',
    })

    expect(cuerpoCambio).toEqual({
      codigo: '654321',
      vigenteHasta: '2027-10-01',
    })
  })

  it('da de alta un fraccionamiento desde un contrato omitiendo opcionales vacíos', async () => {
    let cuerpoRecibido: unknown
    server.use(
      http.post(`${baseUrl}/empresa/contratos/con-1/fraccionamientos`, async ({ request }) => {
        cuerpoRecibido = await request.json()
        return HttpResponse.json(
          {
            fraccionamiento: {
              id: 'f-1',
              nombre: 'Lomas Verdes',
              domicilio: {
                calle: 'Av. Principal',
                numeroExterior: '12',
                numeroInterior: null,
                colonia: 'Centro',
                codigoPostal: '72000',
                municipio: 'Puebla',
                entidadFederativaClave: '21',
              },
              zonaHoraria: 'America/Mexico_City',
              estaActivo: true,
              creadoEn: '2026-12-23T12:00:00Z',
              actualizadoEn: '2026-12-23T12:00:00Z',
              tienePerimetro: false,
              permiteGuardiasPropios: false,
            },
            cliente: { clienteId: 'cli-1', razonSocial: CLIENTE_EJEMPLO.razonSocial },
            administradores: [
              {
                id: 'adm-1',
                nombre: 'Laura Pérez',
                correo: 'laura@lomas.mx',
                puedeGestionarListaRestringida: true,
                tieneDobleFactor: false,
                desde: '2026-12-23T12:00:00Z',
              },
            ],
            correoEnviado: false,
          },
          { status: 201 },
        )
      }),
    )

    const respuesta = await darDeAltaFraccionamientoContrato('con-1', {
      nombre: '  Lomas Verdes  ',
      domicilio: {
        calle: ' Av. Principal ',
        numeroExterior: '12',
        numeroInterior: '',
        colonia: 'Centro',
        codigoPostal: '72000',
        municipio: 'Puebla',
        entidadFederativaClave: '21',
      },
      zonaHoraria: '',
      administrador: {
        nombre: '  Laura Pérez  ',
        correo: '  laura@lomas.mx  ',
        telefono: '2221234567',
      },
      puedeGestionarListaRestringida: true,
      codigo: '123456',
    })

    expect(cuerpoRecibido).toEqual({
      codigo: '123456',
      nombre: 'Lomas Verdes',
      domicilio: {
        calle: 'Av. Principal',
        numeroExterior: '12',
        colonia: 'Centro',
        codigoPostal: '72000',
        municipio: 'Puebla',
        entidadFederativaClave: '21',
      },
      administrador: {
        nombre: 'Laura Pérez',
        correo: 'laura@lomas.mx',
        telefono: '+522221234567',
      },
      puedeGestionarListaRestringida: true,
    })
    expect(respuesta.fraccionamiento.permiteGuardiasPropios).toBe(false)
    expect(respuesta.correoEnviado).toBe(false)
  })

  it('rechaza el alta de fraccionamiento si falta permiteGuardiasPropios', async () => {
    server.use(
      http.post(`${baseUrl}/empresa/contratos/con-1/fraccionamientos`, () =>
        HttpResponse.json(
          {
            fraccionamiento: {
              id: 'f-1',
              nombre: 'Lomas Verdes',
              domicilio: {
                calle: 'Av. Principal',
                numeroExterior: '12',
                numeroInterior: null,
                colonia: 'Centro',
                codigoPostal: '72000',
                municipio: 'Puebla',
                entidadFederativaClave: '21',
              },
              zonaHoraria: 'America/Mexico_City',
              estaActivo: true,
              creadoEn: '2026-12-23T12:00:00Z',
              actualizadoEn: '2026-12-23T12:00:00Z',
              tienePerimetro: false,
            },
            cliente: { clienteId: 'cli-1', razonSocial: CLIENTE_EJEMPLO.razonSocial },
            administradores: [],
            correoEnviado: false,
          },
          { status: 201 },
        ),
      ),
    )

    await expect(
      darDeAltaFraccionamientoContrato('con-1', {
        nombre: 'Lomas Verdes',
        domicilio: {
          calle: 'Av. Principal',
          numeroExterior: '12',
          numeroInterior: '',
          colonia: 'Centro',
          codigoPostal: '72000',
          municipio: 'Puebla',
          entidadFederativaClave: '21',
        },
        zonaHoraria: '',
        administrador: {
          nombre: 'Laura Pérez',
          correo: 'laura@lomas.mx',
          telefono: '2221234567',
        },
        puedeGestionarListaRestringida: true,
        codigo: '123456',
      }),
    ).rejects.toThrow()
  })

  it('recorre todas las páginas al listar todos los clientes', async () => {
    const urls: string[] = []
    server.use(
      http.get(`${baseUrl}/empresa/clientes`, ({ request }) => {
        urls.push(request.url)
        const pagina = Number(new URL(request.url).searchParams.get('pagina'))
        if (pagina === 1) {
          return HttpResponse.json({
            clientes: [{ ...CLIENTE_EJEMPLO, id: 'cli-1', razonSocial: 'Cliente Uno' }],
            pagina: 1,
            porPagina: 50,
            total: 2,
          })
        }
        return HttpResponse.json({
          clientes: [{ ...CLIENTE_EJEMPLO, id: 'cli-2', razonSocial: 'Cliente Dos' }],
          pagina: 2,
          porPagina: 50,
          total: 2,
        })
      }),
    )

    const todos = await listarTodosLosClientes()

    expect(urls).toEqual([
      `${baseUrl}/empresa/clientes?pagina=1&porPagina=50`,
      `${baseUrl}/empresa/clientes?pagina=2&porPagina=50`,
    ])
    expect(todos.map((cliente) => cliente.id)).toEqual(['cli-1', 'cli-2'])
  })

  it('determina si un contrato está vigente usando la fecha local', () => {
    expect(estadoDelContrato(CONTRATO_EJEMPLO, '2026-10-01')).toBe('vigente')
    expect(contratoEstaVigente(CONTRATO_EJEMPLO, '2026-10-01')).toBe(true)
    expect(estadoDelContrato({ ...CONTRATO_EJEMPLO, estaAnulado: true }, '2026-10-01')).toBe('anulado')
    expect(contratoEstaVigente({ ...CONTRATO_EJEMPLO, estaAnulado: true }, '2026-10-01')).toBe(false)
    expect(estadoDelContrato(CONTRATO_EJEMPLO, '2026-09-30')).toBe('por_iniciar')
    expect(estadoDelContrato({ ...CONTRATO_EJEMPLO, vigenteHasta: '2026-11-01' }, '2026-11-02')).toBe(
      'terminado',
    )
  })
})
