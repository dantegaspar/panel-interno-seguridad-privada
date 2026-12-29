import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'
import type { Papel, Sesion } from '@/entities/sesion/types'
import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'
import { elegirOpcion } from '@/testing/select'

import { PaginaFraccionamientos } from './pagina-fraccionamientos'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

function sesionCon(papeles: Papel[]): Sesion {
  return {
    id: 'yo',
    nombre: 'Ana Dirección',
    correo: 'ana@islasgower.mx',
    papeles,
    expiraEn: '2026-12-22T22:00:00Z',
  }
}

function renderizar(papeles: Papel[], rutaInicial = '/fraccionamientos') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles))

  const rootRoute = createRootRoute()
  const privadoRoute = createRoute({ getParentRoute: () => rootRoute, id: '_privado' })
  const rutaFracc = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/fraccionamientos',
    validateSearch: (search: Record<string, unknown>) => ({
      pagina: typeof search.pagina === 'number' ? search.pagina : undefined,
    }),
    component: PaginaFraccionamientos,
  })
  const rutaDetalle = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/fraccionamientos/$fraccionamientoId',
    component: () => <div>Detalle</div>,
  })
  const history = createMemoryHistory({ initialEntries: [rutaInicial] })
  const router = createRouter({
    routeTree: rootRoute.addChildren([privadoRoute.addChildren([rutaFracc, rutaDetalle])]),
    history,
  })

  return {
    router,
    history,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  }
}

describe('PaginaFraccionamientos', () => {
  it('muestra sin permiso a un papel no autorizado sin pedir el listado', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () => {
        llamadas += 1
        return HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )

    renderizar(['cobranza'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('muestra el listado sin columnas de maqueta y enlaza cada fila con su página', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
        HttpResponse.json({
          fraccionamientos: [
            {
              id: 'f-1',
              nombre: 'Bosques del Valle',
              municipio: 'Puebla',
              estaActivo: true,
              creadoEn: '2026-10-01T15:00:00Z',
              administradoresVigentes: 0,
              cliente: null,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
    )

    renderizar(['direccion'])

    const enlace = await screen.findByRole('link', { name: /Bosques del Valle/i })
    expect(enlace).toHaveAttribute('href', '/fraccionamientos/f-1')
    expect(screen.getByText('Sin cliente · Puebla')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nuevo fraccionamiento/i })).not.toBeInTheDocument()
    expect(screen.queryByText('Casetas')).not.toBeInTheDocument()
    expect(screen.queryByText('Guardias hoy')).not.toBeInTheDocument()
  })

  it('redirige con replace a la última página si la URL pide una página fuera de rango', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? '1')
        if (pagina === 2) {
          return HttpResponse.json({
            fraccionamientos: [
              {
                id: 'f-21',
                nombre: 'Lomas del Sur',
                municipio: 'Puebla',
                estaActivo: true,
                creadoEn: '2026-10-01T15:00:00Z',
                administradoresVigentes: 1,
                cliente: null,
              },
            ],
            pagina: 2,
            porPagina: 20,
            total: 21,
          })
        }
        return HttpResponse.json({ fraccionamientos: [], pagina, porPagina: 20, total: 21 })
      }),
    )

    const { router, history } = renderizar(['direccion'], '/fraccionamientos?pagina=99')

    expect(await screen.findByText('Lomas del Sur')).toBeInTheDocument()
    expect(screen.queryByText('Sin fraccionamientos registrados')).not.toBeInTheDocument()
    expect(router.state.location.search).toEqual({ pagina: 2 })
    expect(history.length).toBe(1)
  })

  it('muestra el estado vacío solo cuando el total es cero', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
        HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
    )

    renderizar(['direccion'], '/fraccionamientos')

    expect(await screen.findByText('Sin fraccionamientos registrados')).toBeInTheDocument()
  })

  it('oculta Agregar fraccionamiento a papeles que no gestionan clientes', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
        HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
    )

    renderizar(['soporte'], '/fraccionamientos')

    expect(await screen.findByText('Sin fraccionamientos registrados')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Agregar fraccionamiento/i })).not.toBeInTheDocument()
  })

  it('agrega un fraccionamiento eligiendo cliente activo y contrato vigente y evita doble envío', async () => {
    let llamadasPost = 0
    let cuerpoEnviado: unknown
    let responderPost!: () => void
    const promesa = new Promise<void>((resolve) => {
      responderPost = resolve
    })
    const clienteActivo = {
      id: 'cli-1',
      razonSocial: 'Administradora Bosques',
      rfc: 'ABO180412K21',
      tipo: 'empresa_administradora' as const,
      contacto: { nombre: 'Mariana Treviño', correo: 'mariana@bosques.mx', telefono: '+525512345678' },
      domicilioFiscal: 'Av. Reforma 100',
      estado: 'activo' as const,
      creadoEn: '2026-10-01T15:00:00Z',
    }
    const clienteSuspendido = {
      ...clienteActivo,
      id: 'cli-2',
      razonSocial: 'Cliente Suspendido',
      estado: 'suspendido' as const,
    }
    const contratoVigente = {
      id: 'con-1',
      clienteId: 'cli-1',
      plan: {
        planId: 'plan-1',
        precioPactadoEnCentavos: 1950000,
        maximoVigenteDesde: '2026-01-01',
        precioDesdeElPeriodo: '2026-01',
      },
      paquetes: [],
      vigenteDesde: '2026-01-01',
      vigenteHasta: null,
      modalidadDeTablets: 'renta' as const,
      estaAnulado: false,
    }
    const contratoAnulado = { ...contratoVigente, id: 'con-2', estaAnulado: true }
    const contratoFuturo = { ...contratoVigente, id: 'con-3', vigenteDesde: '2099-01-01' }

    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
        HttpResponse.json({
          fraccionamientos:
            llamadasPost > 0
              ? [
                  {
                    id: 'f-nuevo',
                    nombre: 'Bosques Sur',
                    municipio: 'Puebla',
                    estaActivo: true,
                    creadoEn: '2026-12-29T12:00:00Z',
                    administradoresVigentes: 1,
                    cliente: { clienteId: 'cli-1', razonSocial: 'Administradora Bosques' },
                  },
                ]
              : [],
          pagina: 1,
          porPagina: 20,
          total: llamadasPost > 0 ? 1 : 0,
        }),
      ),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({
          clientes: [clienteActivo, clienteSuspendido],
          pagina: 1,
          porPagina: 50,
          total: 2,
        }),
      ),
      http.get(`${baseUrl}/empresa/planes`, () =>
        HttpResponse.json([
          {
            id: 'plan-1',
            nombre: 'Pro',
            minimoFraccionamientos: 1,
            maximoFraccionamientos: 5,
            incluyeGuardias: true,
            precioVigente: { precioEnCentavos: 1950000, vigenteDesde: '2026-01-01', vigenteHasta: null },
          },
        ]),
      ),
      http.get(`${baseUrl}/empresa/clientes/cli-1/contratos`, () =>
        HttpResponse.json([contratoVigente, contratoAnulado, contratoFuturo]),
      ),
      http.post(`${baseUrl}/empresa/contratos/con-1/fraccionamientos`, async ({ request }) => {
        llamadasPost += 1
        cuerpoEnviado = await request.json()
        await promesa
        return HttpResponse.json(
          {
            fraccionamiento: {
              id: 'f-nuevo',
              nombre: 'Bosques Sur',
              domicilio: {
                calle: 'Av. Sur',
                numeroExterior: '10',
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
            cliente: { clienteId: 'cli-1', razonSocial: 'Administradora Bosques' },
            administradores: [],
            correoEnviado: true,
          },
          { status: 201 },
        )
      }),
    )

    const user = userEvent.setup()
    renderizar(['operacion'], '/fraccionamientos')

    await user.click(await screen.findByRole('button', { name: /Agregar fraccionamiento/i }))

    const selectorCliente = await screen.findByLabelText(/Cliente activo/i)
    await user.click(screen.getByRole('button', { name: 'Agregar fraccionamiento' }))
    expect(await screen.findByText('Seleccione un cliente activo.')).toBeInTheDocument()

    await user.click(selectorCliente)
    expect(screen.queryByRole('option', { name: 'Cliente Suspendido' })).not.toBeInTheDocument()
    await user.click(screen.getByRole('option', { name: 'Administradora Bosques' }))

    const selectorContrato = await screen.findByLabelText(/Contrato vigente/i)
    await user.click(screen.getByRole('button', { name: 'Agregar fraccionamiento' }))
    expect(await screen.findByText('Seleccione un contrato vigente.')).toBeInTheDocument()

    await user.click(selectorContrato)
    expect(
      screen.getAllByRole('option').filter((opcion) => /Pro/.test(opcion.textContent ?? '')),
    ).toHaveLength(1)
    await user.click(screen.getByRole('option', { name: /Pro/i }))

    // Pulsar «Agregar» antes de elegir no deja en rojo los campos que todavía no se veían.
    expect(await screen.findByLabelText(/Nombre del fraccionamiento/i)).not.toHaveAttribute(
      'aria-invalid',
      'true',
    )
    expect(document.querySelectorAll('[aria-invalid="true"]')).toHaveLength(0)

    await user.click(screen.getByRole('checkbox', { name: 'Usar los datos del contacto del cliente' }))
    await user.type(screen.getByLabelText(/Nombre del fraccionamiento/i), 'Bosques Sur')
    await user.type(screen.getByLabelText(/^Calle/i), 'Av. Sur')
    await user.type(screen.getByLabelText(/Número exterior/i), '10')
    await user.type(screen.getByLabelText(/^Colonia/i), 'Centro')
    await user.type(screen.getByLabelText(/Código postal/i), '72000')
    await user.type(screen.getByLabelText(/Municipio o alcaldía/i), 'Puebla')
    await elegirOpcion(user, screen.getByLabelText(/Entidad federativa/i), 'Puebla')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '654321')
    await user.dblClick(screen.getByRole('button', { name: 'Agregar fraccionamiento' }))

    await waitFor(() => expect(llamadasPost).toBe(1))
    responderPost()

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(cuerpoEnviado).toMatchObject({
      codigo: '654321',
      nombre: 'Bosques Sur',
      administrador: {
        nombre: 'Mariana Treviño',
        correo: 'mariana@bosques.mx',
        telefono: '+525512345678',
      },
    })
    expect(await screen.findByRole('link', { name: /Bosques Sur/i })).toBeInTheDocument()
  })

  it('muestra aviso cuando no hay clientes activos o cuando falla la carga al agregar fraccionamiento', async () => {
    let intentos = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
        HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/clientes`, () => {
        intentos += 1
        if (intentos === 1) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({ clientes: [], pagina: 1, porPagina: 50, total: 0 })
      }),
      http.get(`${baseUrl}/empresa/planes`, () => HttpResponse.json([])),
    )

    const user = userEvent.setup()
    renderizar(['direccion'], '/fraccionamientos')

    await user.click(await screen.findByRole('button', { name: /Agregar fraccionamiento/i }))
    await user.click(await screen.findByRole('button', { name: /Reintentar/i }))
    expect(await screen.findByText('No hay clientes activos registrados.')).toBeInTheDocument()
    expect(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Agregar fraccionamiento' }),
    ).toBeDisabled()
  })

  it('muestra aviso cuando el cliente elegido no tiene contratos vigentes', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
        HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/clientes`, () =>
        HttpResponse.json({
          clientes: [
            {
              id: 'cli-1',
              razonSocial: 'Cliente Sin Contrato',
              rfc: 'CSC180412K21',
              tipo: 'empresa_administradora',
              contacto: { nombre: 'Ana Ruiz', correo: 'ana@csc.mx', telefono: '+525512345678' },
              domicilioFiscal: 'Av. Reforma 100',
              estado: 'activo',
              creadoEn: '2026-10-01T15:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 50,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/planes`, () => HttpResponse.json([])),
      http.get(`${baseUrl}/empresa/clientes/cli-1/contratos`, () => HttpResponse.json([])),
    )

    const user = userEvent.setup()
    renderizar(['direccion'], '/fraccionamientos')

    await user.click(await screen.findByRole('button', { name: /Agregar fraccionamiento/i }))
    await elegirOpcion(user, await screen.findByLabelText(/Cliente activo/i), 'Cliente Sin Contrato')
    expect(await screen.findByText('Este cliente no tiene contratos vigentes.')).toBeInTheDocument()
    expect(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Agregar fraccionamiento' }),
    ).toBeDisabled()
  })
})
