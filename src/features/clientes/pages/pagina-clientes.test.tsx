import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { describe, expect, it, vi } from 'vitest'

import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'
import type { Papel, Sesion } from '@/entities/sesion/types'
import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'
import { elegirOpcion } from '@/testing/select'

import { PaginaClientes } from './pagina-clientes'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

function sesionCon(papeles: Papel[]): Sesion {
  return {
    id: 'yo',
    nombre: 'Ana Dirección',
    correo: 'ana@islasgower.mx',
    papeles,
    expiraEn: '2026-12-23T22:00:00Z',
  }
}

function renderizar(papeles: Papel[], rutaInicial = '/clientes') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles))

  const rootRoute = createRootRoute()
  const privadoRoute = createRoute({ getParentRoute: () => rootRoute, id: '_privado' })
  const rutaClientes = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/clientes',
    validateSearch: (search: Record<string, unknown>) => ({
      pagina: typeof search.pagina === 'number' ? search.pagina : undefined,
    }),
    component: PaginaClientes,
  })
  const history = createMemoryHistory({ initialEntries: [rutaInicial] })
  const router = createRouter({
    routeTree: rootRoute.addChildren([privadoRoute.addChildren([rutaClientes])]),
    history,
  })

  return {
    queryClient,
    router,
    history,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  }
}

function fraccionamientoDe(id: string, nombre: string, clienteId: string) {
  return {
    id,
    nombre,
    municipio: 'Zapopan',
    estaActivo: false,
    creadoEn: '2026-01-10T18:00:00Z',
    administradoresVigentes: 0,
    cliente: { clienteId, razonSocial: 'Administradora Bosques' },
  }
}

function equipoDe(numeroSerie: string, estaPorRecuperar: boolean) {
  return {
    id: numeroSerie,
    tipo: 'tablet',
    modelo: 'Lenovo',
    numeroSerie,
    modalidad: 'renta',
    estado: 'instalado',
    fechaDeEntrega: null,
    estaPorRecuperar,
  }
}

const PLAN_PRO = {
  id: 'plan-1',
  nombre: 'Pro',
  minimoFraccionamientos: 3,
  maximoFraccionamientos: 5,
  incluyeGuardias: true,
  precioVigente: { precioEnCentavos: 1950000, vigenteDesde: '2026-01-01', vigenteHasta: null },
}

const PAQUETE_CENTINELA = {
  id: 'paq-1',
  nombre: 'Centinela',
  precioVigente: { precioEnCentavos: 120000, vigenteDesde: '2026-01-01', vigenteHasta: null },
}

const CLIENTE_ACTIVO = {
  id: 'cli-1',
  razonSocial: 'Administradora Bosques, S.A. de C.V.',
  rfc: 'ABO180412K21',
  tipo: 'empresa_administradora' as const,
  contacto: {
    nombre: 'Mariana Treviño',
    correo: 'mariana@bosques.mx',
    telefono: '+525512345678',
  },
  domicilioFiscal: 'Av. Reforma 100, Puebla',
  estado: 'activo' as const,
  creadoEn: '2026-10-01T15:00:00Z',
}

const CONTRATO_VIGENTE = {
  id: 'con-1',
  clienteId: 'cli-1',
  plan: {
    planId: 'plan-1',
    precioPactadoEnCentavos: 1950000,
    maximoVigenteDesde: '2026-10-01',
    precioDesdeElPeriodo: '2026-10',
  },
  paquetes: [{ paqueteId: 'paq-1', precioPactadoEnCentavos: 120000 }],
  vigenteDesde: '2026-01-01',
  vigenteHasta: null,
  modalidadDeTablets: 'renta' as const,
  estaAnulado: false,
  estaBajoElMinimoDelPlan: true,
}

function handlersCatalogo() {
  return [
    http.get(`${baseUrl}/empresa/planes`, () => HttpResponse.json([PLAN_PRO])),
    http.get(`${baseUrl}/empresa/paquetes`, () => HttpResponse.json([PAQUETE_CENTINELA])),
  ]
}

describe('PaginaClientes', () => {
  it('muestra sin permiso a un papel no autorizado sin pedir el listado', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/clientes`, () => {
        llamadas += 1
        return HttpResponse.json({ clientes: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )

    renderizar(['soporte'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nuevo cliente/i })).not.toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('muestra el listado real sin buscador, saldo ni cupo, y maneja vacío y error con reintento', async () => {
    let intentos = 0
    server.use(
      http.get(`${baseUrl}/empresa/clientes`, () => {
        intentos += 1
        if (intentos === 1) return problemHttpResponse(500, 'error-interno')
        if (intentos === 2) return HttpResponse.json({ clientes: [], pagina: 1, porPagina: 20, total: 0 })
        return HttpResponse.json({ clientes: [CLIENTE_ACTIVO], pagina: 1, porPagina: 20, total: 1 })
      }),
    )

    const user = userEvent.setup()
    renderizar(['cobranza'])

    await user.click(await screen.findByRole('button', { name: /Reintentar/i }))
    expect(await screen.findByText('Sin clientes registrados')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByText('Saldo')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nuevo cliente/i })).not.toBeInTheDocument()
  })

  it('redirige con replace a la última página cuando la URL está fuera de rango', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/clientes`, ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? '1')
        if (pagina === 2) {
          return HttpResponse.json({ clientes: [CLIENTE_ACTIVO], pagina: 2, porPagina: 20, total: 21 })
        }
        return HttpResponse.json({ clientes: [], pagina, porPagina: 20, total: 21 })
      }),
    )

    const { router, history } = renderizar(['operacion'], '/clientes?pagina=99')

    expect(await screen.findByText(CLIENTE_ACTIVO.razonSocial)).toBeInTheDocument()
    expect(router.state.location.search).toEqual({ pagina: 2 })
    expect(history.length).toBe(1)
  })

  it('da de alta un cliente, rechaza código inválido y enfoca el campo RFC ante conflicto', async () => {
    let intentos = 0
    server.use(
      ...handlersCatalogo(),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({ clientes: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.post(`${baseUrl}/empresa/clientes`, () => {
        intentos += 1
        if (intentos === 1) {
          return problemHttpResponse(401, 'codigo-invalido', { detail: 'Código inválido.' })
        }
        if (intentos === 2) {
          return problemHttpResponse(409, 'cliente-rfc-repetido', {
            errores: [{ campo: 'rfc', mensaje: 'Otro cliente ya tiene ese RFC.' }],
          })
        }
        return HttpResponse.json(CLIENTE_ACTIVO, { status: 201 })
      }),
    )

    const user = userEvent.setup()
    renderizar(['operacion'])

    await user.click(await screen.findByRole('button', { name: /Nuevo cliente/i }))
    await user.type(screen.getByLabelText(/Razón social/i), CLIENTE_ACTIVO.razonSocial)
    const campoRfc = screen.getByLabelText(/RFC/i)
    await user.type(campoRfc, 'ABO180412K21')
    await user.type(screen.getByLabelText(/Domicilio fiscal/i), CLIENTE_ACTIVO.domicilioFiscal)
    await user.type(screen.getByLabelText(/Persona de contacto/i), 'Mariana Treviño')
    await user.type(screen.getByLabelText(/Correo de contacto/i), 'mariana@bosques.mx')
    await user.type(screen.getByLabelText(/Teléfono de contacto/i), '5512345678')
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '000000')
    await user.click(screen.getByRole('button', { name: 'Registrar cliente' }))

    expect(await screen.findByText('Código inválido.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoCodigo).toHaveFocus())

    await user.type(campoCodigo, '111111')
    await user.click(screen.getByRole('button', { name: 'Registrar cliente' }))

    expect(await screen.findByText('Otro cliente ya tiene ese RFC.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoRfc).toHaveFocus())

    await user.type(campoCodigo, '123456')
    await user.click(screen.getByRole('button', { name: 'Registrar cliente' }))

    // Avanza al paso 2 («Contrato») dentro del mismo diálogo en lugar de cerrarse.
    expect(await screen.findByRole('heading', { name: 'Nuevo contrato' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Continuar después' })).toBeInTheDocument()
    expect(screen.getByText('(Completado)')).toBeInTheDocument()
  })

  it('completa el alta guiada en tres pasos con su propio código y copia el contacto al primer administrador', async () => {
    const codigosClientes: string[] = []
    const codigosContratos: string[] = []
    const enviosFraccionamiento: unknown[] = []
    let clientesListados = false
    server.use(
      ...handlersCatalogo(),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({
          clientes: clientesListados ? [CLIENTE_ACTIVO] : [],
          pagina: 1,
          porPagina: 20,
          total: clientesListados ? 1 : 0,
        }),
      ),
      http.post(`${baseUrl}/empresa/clientes`, async ({ request }) => {
        const body = (await request.json()) as { codigo: string }
        codigosClientes.push(body.codigo)
        clientesListados = true
        return HttpResponse.json(CLIENTE_ACTIVO, { status: 201 })
      }),
      http.post(`${baseUrl}/empresa/clientes/cli-1/contratos`, async ({ request }) => {
        const body = (await request.json()) as { codigo: string }
        codigosContratos.push(body.codigo)
        return HttpResponse.json(CONTRATO_VIGENTE, { status: 201 })
      }),
      http.post(`${baseUrl}/empresa/contratos/con-1/fraccionamientos`, async ({ request }) => {
        enviosFraccionamiento.push(await request.json())
        return HttpResponse.json(
          {
            fraccionamiento: {
              id: 'f-1',
              nombre: 'Bosques Norte',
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
              creadoEn: '2026-12-29T12:00:00Z',
              actualizadoEn: '2026-12-29T12:00:00Z',
              tienePerimetro: false,
              permiteGuardiasPropios: false,
            },
            cliente: { clienteId: 'cli-1', razonSocial: CLIENTE_ACTIVO.razonSocial },
            administradores: [],
            correoEnviado: true,
          },
          { status: 201 },
        )
      }),
    )

    const user = userEvent.setup()
    renderizar(['operacion'])

    // Paso 1: Cliente.
    await user.click(await screen.findByRole('button', { name: /Nuevo cliente/i }))
    await user.type(screen.getByLabelText(/Razón social/i), CLIENTE_ACTIVO.razonSocial)
    await user.type(screen.getByLabelText(/RFC/i), CLIENTE_ACTIVO.rfc)
    await user.type(screen.getByLabelText(/Domicilio fiscal/i), CLIENTE_ACTIVO.domicilioFiscal)
    await user.type(screen.getByLabelText(/Persona de contacto/i), CLIENTE_ACTIVO.contacto.nombre)
    await user.type(screen.getByLabelText(/Correo de contacto/i), CLIENTE_ACTIVO.contacto.correo)
    await user.type(screen.getByLabelText(/Teléfono de contacto/i), '5512345678')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '111111')
    await user.click(screen.getByRole('button', { name: 'Registrar cliente' }))

    // Paso 2: Contrato.
    expect(await screen.findByRole('heading', { name: 'Nuevo contrato' })).toBeInTheDocument()
    expect(await screen.findByText(/Cliente registrado: «Administradora Bosques/i)).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '222222')
    await user.click(screen.getByRole('button', { name: 'Registrar contrato' }))

    // Paso 3: Fraccionamiento con copia del contacto del cliente.
    expect(await screen.findByRole('heading', { name: 'Agregar fraccionamiento' })).toBeInTheDocument()
    const casillaContacto = screen.getByRole('checkbox', {
      name: 'Usar los datos del contacto del cliente',
    })
    await user.click(casillaContacto)

    const campoAdminNombre = screen.getByLabelText(/Nombre completo/i)
    const campoAdminCorreo = screen.getByLabelText(/Correo electrónico/i)
    const campoAdminTelefono = screen.getByLabelText(/Teléfono/i)
    expect(campoAdminNombre).toHaveValue('Mariana Treviño')
    expect(campoAdminCorreo).toHaveValue('mariana@bosques.mx')
    expect(campoAdminTelefono).toHaveValue('5512345678')
    expect(casillaContacto).toBeChecked()

    // Si se modifica un dato manualmente, la casilla se desmarca sola.
    await user.type(campoAdminNombre, ' Jr.')
    expect(casillaContacto).not.toBeChecked()
    await user.click(casillaContacto)
    expect(campoAdminNombre).toHaveValue('Mariana Treviño')
    expect(casillaContacto).toBeChecked()

    await user.type(screen.getByLabelText(/Nombre del fraccionamiento/i), 'Bosques Norte')
    await user.type(screen.getByLabelText(/^Calle/i), 'Av. Reforma')
    await user.type(screen.getByLabelText(/Número exterior/i), '100')
    await user.type(screen.getByLabelText(/^Colonia/i), 'Centro')
    await user.type(screen.getByLabelText(/Código postal/i), '72000')
    await user.type(screen.getByLabelText(/Municipio o alcaldía/i), 'Puebla')
    await elegirOpcion(user, screen.getByLabelText(/Entidad federativa/i), 'Puebla')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '333333')
    await user.click(screen.getByRole('button', { name: 'Agregar fraccionamiento' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(codigosClientes).toEqual(['111111'])
    expect(codigosContratos).toEqual(['222222'])
    expect(enviosFraccionamiento).toHaveLength(1)
    expect(enviosFraccionamiento[0]).toMatchObject({
      codigo: '333333',
      nombre: 'Bosques Norte',
      administrador: {
        nombre: 'Mariana Treviño',
        correo: 'mariana@bosques.mx',
        telefono: '+525512345678',
      },
    })
  })

  it('permite salir con Continuar después tras crear el cliente y retomar desde su detalle', async () => {
    const avisoInfoSpy = vi.spyOn(toast, 'info')
    let clientesListados = false
    server.use(
      ...handlersCatalogo(),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({
          clientes: clientesListados ? [CLIENTE_ACTIVO] : [],
          pagina: 1,
          porPagina: 20,
          total: clientesListados ? 1 : 0,
        }),
      ),
      http.post(`${baseUrl}/empresa/clientes`, () => {
        clientesListados = true
        return HttpResponse.json(CLIENTE_ACTIVO, { status: 201 })
      }),
      http.get(`${baseUrl}/empresa/clientes/cli-1`, () =>
        HttpResponse.json({ ...CLIENTE_ACTIVO, totalDeFraccionamientos: 0, contratos: [] }),
      ),
    )

    const user = userEvent.setup()
    renderizar(['operacion'])

    await user.click(await screen.findByRole('button', { name: /Nuevo cliente/i }))
    await user.type(screen.getByLabelText(/Razón social/i), CLIENTE_ACTIVO.razonSocial)
    await user.type(screen.getByLabelText(/RFC/i), CLIENTE_ACTIVO.rfc)
    await user.type(screen.getByLabelText(/Domicilio fiscal/i), CLIENTE_ACTIVO.domicilioFiscal)
    await user.type(screen.getByLabelText(/Persona de contacto/i), CLIENTE_ACTIVO.contacto.nombre)
    await user.type(screen.getByLabelText(/Correo de contacto/i), CLIENTE_ACTIVO.contacto.correo)
    await user.type(screen.getByLabelText(/Teléfono de contacto/i), '5512345678')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '111111')
    await user.click(screen.getByRole('button', { name: 'Registrar cliente' }))

    await user.click(await screen.findByRole('button', { name: 'Continuar después' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(avisoInfoSpy).toHaveBeenCalledWith(
      'Progreso guardado. Puede continuar desde el detalle de «Administradora Bosques, S.A. de C.V.».',
    )

    await user.click(await screen.findByRole('button', { name: /Administradora Bosques/i }))
    expect(await screen.findByRole('button', { name: /Nuevo contrato/i })).toBeInTheDocument()
    avisoInfoSpy.mockRestore()
  })

  it('sin planes en el catálogo dice qué falta y deja continuar después', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/planes`, () => HttpResponse.json([])),
      http.get(`${baseUrl}/empresa/paquetes`, () => HttpResponse.json([])),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({ clientes: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.post(`${baseUrl}/empresa/clientes`, () => HttpResponse.json(CLIENTE_ACTIVO, { status: 201 })),
    )
    const user = userEvent.setup()
    renderizar(['operacion'])

    await user.click(await screen.findByRole('button', { name: /Nuevo cliente/i }))
    await user.type(screen.getByLabelText(/Razón social/i), CLIENTE_ACTIVO.razonSocial)
    await user.type(screen.getByLabelText(/RFC/i), CLIENTE_ACTIVO.rfc)
    await user.type(screen.getByLabelText(/Domicilio fiscal/i), CLIENTE_ACTIVO.domicilioFiscal)
    await user.type(screen.getByLabelText(/Persona de contacto/i), CLIENTE_ACTIVO.contacto.nombre)
    await user.type(screen.getByLabelText(/Correo de contacto/i), CLIENTE_ACTIVO.contacto.correo)
    await user.type(screen.getByLabelText(/Teléfono de contacto/i), '5512345678')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '111111')
    await user.click(screen.getByRole('button', { name: 'Registrar cliente' }))

    const plan = await screen.findByRole('combobox', { name: /^Plan/ })
    expect(plan).toBeDisabled()
    expect(plan).toHaveAccessibleDescription(/Todavía no hay planes en el catálogo/)

    // Aunque intente guardar, el aviso sigue diciendo qué falta y no «Seleccione un plan».
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '222222')
    await user.click(screen.getByRole('button', { name: 'Registrar contrato' }))
    expect(await screen.findByRole('alert')).toHaveTextContent(/Dirección o Cobranza los registra/)
    expect(screen.getByRole('button', { name: 'Continuar después' })).toBeEnabled()
  })

  it('si falla el paso de fraccionamiento no repite el alta del cliente ni del contrato', async () => {
    let llamadasCliente = 0
    let llamadasContrato = 0
    let llamadasFraccionamiento = 0
    server.use(
      ...handlersCatalogo(),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({ clientes: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.post(`${baseUrl}/empresa/clientes`, () => {
        llamadasCliente += 1
        return HttpResponse.json(CLIENTE_ACTIVO, { status: 201 })
      }),
      http.post(`${baseUrl}/empresa/clientes/cli-1/contratos`, () => {
        llamadasContrato += 1
        return HttpResponse.json(CONTRATO_VIGENTE, { status: 201 })
      }),
      http.post(`${baseUrl}/empresa/contratos/con-1/fraccionamientos`, () => {
        llamadasFraccionamiento += 1
        if (llamadasFraccionamiento === 1) {
          return HttpResponse.error()
        }
        return HttpResponse.json(
          {
            fraccionamiento: {
              id: 'f-1',
              nombre: 'Bosques Norte',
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
              creadoEn: '2026-12-29T12:00:00Z',
              actualizadoEn: '2026-12-29T12:00:00Z',
              tienePerimetro: false,
              permiteGuardiasPropios: false,
            },
            cliente: { clienteId: 'cli-1', razonSocial: CLIENTE_ACTIVO.razonSocial },
            administradores: [],
            correoEnviado: true,
          },
          { status: 201 },
        )
      }),
    )

    const user = userEvent.setup()
    renderizar(['operacion'])

    await user.click(await screen.findByRole('button', { name: /Nuevo cliente/i }))
    await user.type(screen.getByLabelText(/Razón social/i), CLIENTE_ACTIVO.razonSocial)
    await user.type(screen.getByLabelText(/RFC/i), CLIENTE_ACTIVO.rfc)
    await user.type(screen.getByLabelText(/Domicilio fiscal/i), CLIENTE_ACTIVO.domicilioFiscal)
    await user.type(screen.getByLabelText(/Persona de contacto/i), CLIENTE_ACTIVO.contacto.nombre)
    await user.type(screen.getByLabelText(/Correo de contacto/i), CLIENTE_ACTIVO.contacto.correo)
    await user.type(screen.getByLabelText(/Teléfono de contacto/i), '5512345678')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '111111')
    await user.click(screen.getByRole('button', { name: 'Registrar cliente' }))

    expect(await screen.findByRole('heading', { name: 'Nuevo contrato' })).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '222222')
    await user.click(screen.getByRole('button', { name: 'Registrar contrato' }))

    expect(await screen.findByRole('heading', { name: 'Agregar fraccionamiento' })).toBeInTheDocument()
    await user.click(screen.getByRole('checkbox', { name: 'Usar los datos del contacto del cliente' }))
    await user.type(screen.getByLabelText(/Nombre del fraccionamiento/i), 'Bosques Norte')
    await user.type(screen.getByLabelText(/^Calle/i), 'Av. Reforma')
    await user.type(screen.getByLabelText(/Número exterior/i), '100')
    await user.type(screen.getByLabelText(/^Colonia/i), 'Centro')
    await user.type(screen.getByLabelText(/Código postal/i), '72000')
    await user.type(screen.getByLabelText(/Municipio o alcaldía/i), 'Puebla')
    await elegirOpcion(user, screen.getByLabelText(/Entidad federativa/i), 'Puebla')
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '333333')
    await user.click(screen.getByRole('button', { name: 'Agregar fraccionamiento' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/No se pudo conectar/i)
    expect(campoCodigo).toHaveValue('')
    expect(llamadasCliente).toBe(1)
    expect(llamadasContrato).toBe(1)
    expect(llamadasFraccionamiento).toBe(1)

    await user.type(campoCodigo, '444444')
    await user.click(screen.getByRole('button', { name: 'Agregar fraccionamiento' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(llamadasCliente).toBe(1)
    expect(llamadasContrato).toBe(1)
    expect(llamadasFraccionamiento).toBe(2)
  }, 15_000)

  it('evita doble alta de cliente al hacer doble clic en Registrar cliente', async () => {
    let llamadasCliente = 0
    let responderCliente!: () => void
    const promesa = new Promise<void>((resolve) => {
      responderCliente = resolve
    })
    server.use(
      ...handlersCatalogo(),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({ clientes: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.post(`${baseUrl}/empresa/clientes`, async () => {
        llamadasCliente += 1
        await promesa
        return HttpResponse.json(CLIENTE_ACTIVO, { status: 201 })
      }),
    )

    const user = userEvent.setup()
    renderizar(['operacion'])

    await user.click(await screen.findByRole('button', { name: /Nuevo cliente/i }))
    await user.type(screen.getByLabelText(/Razón social/i), CLIENTE_ACTIVO.razonSocial)
    await user.type(screen.getByLabelText(/RFC/i), CLIENTE_ACTIVO.rfc)
    await user.type(screen.getByLabelText(/Domicilio fiscal/i), CLIENTE_ACTIVO.domicilioFiscal)
    await user.type(screen.getByLabelText(/Persona de contacto/i), CLIENTE_ACTIVO.contacto.nombre)
    await user.type(screen.getByLabelText(/Correo de contacto/i), CLIENTE_ACTIVO.contacto.correo)
    await user.type(screen.getByLabelText(/Teléfono de contacto/i), '5512345678')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '111111')
    await user.dblClick(screen.getByRole('button', { name: 'Registrar cliente' }))

    await waitFor(() => expect(llamadasCliente).toBe(1))
    responderCliente()
    expect(await screen.findByRole('heading', { name: 'Nuevo contrato' })).toBeInTheDocument()
    expect(llamadasCliente).toBe(1)
  })

  it('muestra aviso y permite reintentar cuando falla la carga del catálogo en el paso de contrato', async () => {
    let intentosPlanes = 0
    server.use(
      http.get(`${baseUrl}/empresa/planes`, () => {
        intentosPlanes += 1
        if (intentosPlanes === 1) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json([PLAN_PRO])
      }),
      http.get(`${baseUrl}/empresa/paquetes`, () => HttpResponse.json([PAQUETE_CENTINELA])),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({ clientes: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.post(`${baseUrl}/empresa/clientes`, () => HttpResponse.json(CLIENTE_ACTIVO, { status: 201 })),
    )

    const user = userEvent.setup()
    renderizar(['operacion'])

    await user.click(await screen.findByRole('button', { name: /Nuevo cliente/i }))
    await user.type(screen.getByLabelText(/Razón social/i), CLIENTE_ACTIVO.razonSocial)
    await user.type(screen.getByLabelText(/RFC/i), CLIENTE_ACTIVO.rfc)
    await user.type(screen.getByLabelText(/Domicilio fiscal/i), CLIENTE_ACTIVO.domicilioFiscal)
    await user.type(screen.getByLabelText(/Persona de contacto/i), CLIENTE_ACTIVO.contacto.nombre)
    await user.type(screen.getByLabelText(/Correo de contacto/i), CLIENTE_ACTIVO.contacto.correo)
    await user.type(screen.getByLabelText(/Teléfono de contacto/i), '5512345678')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '111111')
    await user.click(screen.getByRole('button', { name: 'Registrar cliente' }))

    await user.click(await screen.findByRole('button', { name: /Reintentar/i }))
    expect(await screen.findByLabelText(/^Plan/i)).toBeInTheDocument()
  })

  it('explica en el paso 3 cuando el contrato creado aún no inicia y cierra con Listo', async () => {
    server.use(
      ...handlersCatalogo(),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({ clientes: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.post(`${baseUrl}/empresa/clientes`, () => HttpResponse.json(CLIENTE_ACTIVO, { status: 201 })),
      http.post(`${baseUrl}/empresa/clientes/cli-1/contratos`, () =>
        HttpResponse.json(
          { ...CONTRATO_VIGENTE, vigenteDesde: '2099-01-01', vigenteHasta: null },
          { status: 201 },
        ),
      ),
    )

    const user = userEvent.setup()
    renderizar(['operacion'])

    await user.click(await screen.findByRole('button', { name: /Nuevo cliente/i }))
    await user.type(screen.getByLabelText(/Razón social/i), CLIENTE_ACTIVO.razonSocial)
    await user.type(screen.getByLabelText(/RFC/i), CLIENTE_ACTIVO.rfc)
    await user.type(screen.getByLabelText(/Domicilio fiscal/i), CLIENTE_ACTIVO.domicilioFiscal)
    await user.type(screen.getByLabelText(/Persona de contacto/i), CLIENTE_ACTIVO.contacto.nombre)
    await user.type(screen.getByLabelText(/Correo de contacto/i), CLIENTE_ACTIVO.contacto.correo)
    await user.type(screen.getByLabelText(/Teléfono de contacto/i), '5512345678')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '111111')
    await user.click(screen.getByRole('button', { name: 'Registrar cliente' }))

    expect(await screen.findByRole('heading', { name: 'Nuevo contrato' })).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '222222')
    await user.click(screen.getByRole('button', { name: 'Registrar contrato' }))

    expect(
      await screen.findByRole('heading', { name: 'Contrato registrado para iniciar después' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Listo' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('muestra la ficha con contratos, impide PATCH sin cambios y oculta acciones de dirección a operación', async () => {
    let llamadasPatch = 0
    server.use(
      ...handlersCatalogo(),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({ clientes: [CLIENTE_ACTIVO], pagina: 1, porPagina: 20, total: 1 }),
      ),
      http.get(`${baseUrl}/empresa/clientes/cli-1`, () =>
        HttpResponse.json({
          ...CLIENTE_ACTIVO,
          totalDeFraccionamientos: 2,
          contratos: [CONTRATO_VIGENTE],
        }),
      ),
      http.patch(`${baseUrl}/empresa/clientes/cli-1`, async ({ request }) => {
        llamadasPatch += 1
        const body = (await request.json()) as Record<string, unknown>
        expect(body).toEqual({ codigo: '123456', domicilioFiscal: 'Av. Juárez 200' })
        return HttpResponse.json({ ...CLIENTE_ACTIVO, domicilioFiscal: 'Av. Juárez 200' })
      }),
    )

    const user = userEvent.setup()
    renderizar(['operacion'])

    await user.click(await screen.findByRole('button', { name: /Administradora Bosques/i }))

    expect(await screen.findByText('Pro')).toBeInTheDocument()
    expect(screen.getByText('Bajo el mínimo del plan')).toBeInTheDocument()
    expect(screen.getByText(/Centinela/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Dar de baja/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /Editar datos/i }))
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '123456')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByText('No hay cambios por guardar.')).toBeInTheDocument()
    expect(llamadasPatch).toBe(0)

    const campoDomicilio = screen.getByLabelText(/Domicilio fiscal/i)
    await user.clear(campoDomicilio)
    await user.type(campoDomicilio, 'Av. Juárez 200')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    await waitFor(() => expect(llamadasPatch).toBe(1))
  })

  it('atiende baja-cliente-sin-terminar y muestra equipo por recuperar al completar la baja', async () => {
    let intentosBaja = 0
    server.use(
      ...handlersCatalogo(),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({ clientes: [CLIENTE_ACTIVO], pagina: 1, porPagina: 20, total: 1 }),
      ),
      http.get(`${baseUrl}/empresa/clientes/cli-1`, () =>
        HttpResponse.json({ ...CLIENTE_ACTIVO, totalDeFraccionamientos: 1, contratos: [] }),
      ),
      http.post(`${baseUrl}/empresa/clientes/cli-1/baja`, () => {
        intentosBaja += 1
        if (intentosBaja === 1) {
          return problemHttpResponse(500, 'baja-cliente-sin-terminar', {
            detail: 'No se pudo cerrar un fraccionamiento; repita la baja.',
          })
        }
        return new HttpResponse(null, { status: 204 })
      }),
      http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
        HttpResponse.json({
          fraccionamientos: [
            fraccionamientoDe('frac-1', 'Bosques I', 'cli-1'),
            fraccionamientoDe('frac-2', 'Lomas', 'cli-2'),
          ],
          pagina: 1,
          porPagina: 50,
          total: 2,
        }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/frac-1/equipos`, () =>
        HttpResponse.json({
          equipos: [equipoDe('TAB-900', true), equipoDe('TAB-901', false)],
          pagina: 1,
          porPagina: 50,
          total: 2,
        }),
      ),
    )

    const user = userEvent.setup()
    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: /Administradora Bosques/i }))
    await user.click(await screen.findByRole('button', { name: /Dar de baja/i }))

    expect(screen.getByText(/sus contratos vigentes terminarán hoy/i)).toBeInTheDocument()
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '111111')
    await user.click(screen.getByRole('button', { name: 'Dar de baja' }))

    expect(await screen.findByText(/repita la baja para terminar/i)).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')

    await user.type(campoCodigo, '222222')
    await user.click(screen.getByRole('button', { name: 'Repetir baja' }))

    expect(await screen.findByText('Equipo por recuperar')).toBeInTheDocument()
    expect(screen.getByText('TAB-900')).toBeInTheDocument()
    expect(screen.queryByText('TAB-901')).not.toBeInTheDocument()
    expect(screen.getByText('Bosques I')).toBeInTheDocument()
  })

  it('no permite reactivar un cliente suspendido pero sí uno dado de baja', async () => {
    let reactivado = false
    server.use(
      ...handlersCatalogo(),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({
          clientes: [
            { ...CLIENTE_ACTIVO, id: 'cli-2', razonSocial: 'Cliente Suspendido', estado: 'suspendido' },
            { ...CLIENTE_ACTIVO, id: 'cli-3', razonSocial: 'Cliente Baja', estado: 'dado_de_baja' },
          ],
          pagina: 1,
          porPagina: 20,
          total: 2,
        }),
      ),
      http.get(`${baseUrl}/empresa/clientes/cli-2`, () =>
        HttpResponse.json({
          ...CLIENTE_ACTIVO,
          id: 'cli-2',
          razonSocial: 'Cliente Suspendido',
          estado: 'suspendido',
          totalDeFraccionamientos: 1,
          contratos: [],
        }),
      ),
      http.get(`${baseUrl}/empresa/clientes/cli-3`, () =>
        HttpResponse.json({
          ...CLIENTE_ACTIVO,
          id: 'cli-3',
          razonSocial: 'Cliente Baja',
          estado: 'dado_de_baja',
          totalDeFraccionamientos: 0,
          contratos: [],
        }),
      ),
      http.post(`${baseUrl}/empresa/clientes/cli-3/reactivacion`, () => {
        reactivado = true
        return new HttpResponse(null, { status: 204 })
      }),
    )

    const user = userEvent.setup()
    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: /Cliente Suspendido/i }))
    expect(await screen.findByText(/la suspensión se levanta aparte/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Reactivar' })).not.toBeInTheDocument()

    await user.keyboard('{Escape}')
    await user.click(await screen.findByRole('button', { name: /Cliente Baja/i }))
    await user.click(await screen.findByRole('button', { name: 'Reactivar' }))
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Reactivar cliente' }))

    await waitFor(() => expect(reactivado).toBe(true))
  })

  it('bloquea plan y fechas en contrato vigente para operación', async () => {
    server.use(
      ...handlersCatalogo(),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({ clientes: [CLIENTE_ACTIVO], pagina: 1, porPagina: 20, total: 1 }),
      ),
      http.get(`${baseUrl}/empresa/clientes/cli-1`, () =>
        HttpResponse.json({
          ...CLIENTE_ACTIVO,
          totalDeFraccionamientos: 1,
          contratos: [CONTRATO_VIGENTE],
        }),
      ),
    )

    const user = userEvent.setup()
    renderizar(['operacion'])

    await user.click(await screen.findByRole('button', { name: /Administradora Bosques/i }))
    await user.click(await screen.findByRole('button', { name: /Editar contrato/i }))

    expect(screen.getByLabelText(/^Plan/i)).toBeDisabled()
    expect(screen.getByLabelText(/Vigente desde/i)).toBeDisabled()
    expect(screen.getByLabelText(/Vigente hasta/i)).toBeDisabled()
    expect(screen.getByLabelText(/Modalidad de tablets/i)).toBeEnabled()
  })

  it('permite agregar fraccionamiento desde contrato vigente e invalida fraccionamientos-empresa', async () => {
    const avisoSpy = vi.spyOn(toast, 'warning')
    let fraccEnviado: unknown
    server.use(
      ...handlersCatalogo(),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({ clientes: [CLIENTE_ACTIVO], pagina: 1, porPagina: 20, total: 1 }),
      ),
      http.get(`${baseUrl}/empresa/clientes/cli-1`, () =>
        HttpResponse.json({
          ...CLIENTE_ACTIVO,
          totalDeFraccionamientos: 1,
          contratos: [CONTRATO_VIGENTE],
        }),
      ),
      http.post(`${baseUrl}/empresa/contratos/con-1/fraccionamientos`, async ({ request }) => {
        fraccEnviado = await request.json()
        return HttpResponse.json(
          {
            fraccionamiento: {
              id: 'f-1',
              nombre: 'Bosques II',
              domicilio: {
                calle: 'Av. Central',
                numeroExterior: '50',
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
            cliente: { clienteId: 'cli-1', razonSocial: CLIENTE_ACTIVO.razonSocial },
            administradores: [],
            correoEnviado: false,
          },
          { status: 201 },
        )
      }),
    )

    const user = userEvent.setup()
    const { queryClient } = renderizar(['operacion'])
    const invalidarSpy = vi.spyOn(queryClient, 'invalidateQueries')

    await user.click(await screen.findByRole('button', { name: /Administradora Bosques/i }))
    await user.click(await screen.findByRole('button', { name: /Agregar fraccionamiento/i }))
    await user.type(screen.getByLabelText(/Nombre del fraccionamiento/i), 'Bosques II')
    await user.type(screen.getByLabelText(/^Calle/i), 'Av. Central')
    await user.type(screen.getByLabelText(/Número exterior/i), '50')
    await user.type(screen.getByLabelText(/^Colonia/i), 'Centro')
    await user.type(screen.getByLabelText(/Código postal/i), '72000')
    await user.type(screen.getByLabelText(/Municipio o alcaldía/i), 'Puebla')
    await elegirOpcion(user, screen.getByLabelText(/Entidad federativa/i), 'Puebla')
    await user.type(screen.getByLabelText(/Nombre completo/i), 'Laura Méndez')
    await user.type(screen.getByLabelText(/Correo electrónico/i), 'laura@bosques.mx')
    await user.type(screen.getByLabelText(/Teléfono/i), '2221234567')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Agregar fraccionamiento' }))

    await waitFor(() =>
      expect(fraccEnviado).toEqual({
        codigo: '123456',
        nombre: 'Bosques II',
        domicilio: {
          calle: 'Av. Central',
          numeroExterior: '50',
          colonia: 'Centro',
          codigoPostal: '72000',
          municipio: 'Puebla',
          entidadFederativaClave: '21',
        },
        administrador: {
          nombre: 'Laura Méndez',
          correo: 'laura@bosques.mx',
          telefono: '+522221234567',
        },
        puedeGestionarListaRestringida: true,
      }),
    )
    expect(avisoSpy).toHaveBeenCalledWith(
      'Fraccionamiento agregado, pero el correo no salió',
      expect.anything(),
    )
    expect(invalidarSpy).toHaveBeenCalledWith({ queryKey: ['fraccionamientos-empresa'] })
    avisoSpy.mockRestore()
  })

  it('muestra Calle a todo el ancho y los dos números debajo en dos columnas al agregar fraccionamiento', async () => {
    server.use(
      ...handlersCatalogo(),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({ clientes: [CLIENTE_ACTIVO], pagina: 1, porPagina: 20, total: 1 }),
      ),
      http.get(`${baseUrl}/empresa/clientes/cli-1`, () =>
        HttpResponse.json({
          ...CLIENTE_ACTIVO,
          totalDeFraccionamientos: 1,
          contratos: [CONTRATO_VIGENTE],
        }),
      ),
    )

    const user = userEvent.setup()
    renderizar(['operacion'])

    await user.click(await screen.findByRole('button', { name: /Administradora Bosques/i }))
    await user.click(await screen.findByRole('button', { name: /Agregar fraccionamiento/i }))

    const campoCalle = screen.getByLabelText(/^Calle/i).closest('.flex-col')
    const campoExterior = screen.getByLabelText(/Número exterior/i).closest('.flex-col')
    const campoInterior = screen.getByLabelText(/Número interior/i).closest('.flex-col')

    expect(campoCalle).not.toBeNull()
    expect(campoExterior).not.toBeNull()
    expect(campoInterior).not.toBeNull()

    expect(campoCalle).not.toHaveClass('sm:col-span-2')
    expect(campoCalle?.parentElement).not.toHaveClass('sm:grid-cols-3')

    const filaNumeros = campoExterior?.parentElement
    expect(filaNumeros).toBe(campoInterior?.parentElement)
    expect(filaNumeros).toHaveClass('grid', 'gap-4', 'sm:grid-cols-2')
    expect(filaNumeros).not.toHaveClass('grid-cols-2')
    expect(campoCalle?.nextElementSibling).toBe(filaNumeros)

    await user.click(screen.getByRole('button', { name: 'Agregar fraccionamiento' }))

    expect(await screen.findByText('Ingrese la calle.')).toBeInTheDocument()
    expect(screen.getByText('Ingrese el número exterior.')).toBeInTheDocument()
    expect(campoExterior?.parentElement).toBe(campoInterior?.parentElement)
  })

  it('muestra el plan y los paquetes con su precio pactado aunque ya no vengan en el catálogo al editar', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/planes`, () => HttpResponse.json([])),
      http.get(`${baseUrl}/empresa/paquetes`, () => HttpResponse.json([])),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({ clientes: [CLIENTE_ACTIVO], pagina: 1, porPagina: 20, total: 1 }),
      ),
      http.get(`${baseUrl}/empresa/clientes/cli-1`, () =>
        HttpResponse.json({
          ...CLIENTE_ACTIVO,
          totalDeFraccionamientos: 1,
          contratos: [CONTRATO_VIGENTE],
        }),
      ),
    )

    const user = userEvent.setup()
    renderizar(['cobranza'])

    await user.click(await screen.findByRole('button', { name: /Administradora Bosques/i }))
    await user.click(await screen.findByRole('button', { name: /Editar contrato/i }))

    expect(screen.getByLabelText(/^Plan/i)).toHaveTextContent(/Plan del catálogo.*19,500\.00/i)
    const checkboxPaquete = screen.getByRole('checkbox', { name: /Paquete del catálogo.*1,200\.00/i })
    expect(checkboxPaquete).toBeChecked()
  })
})
