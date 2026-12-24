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

import { PaginaCobranza } from './pagina-cobranza'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

function sesionCon(papeles: Papel[]): Sesion {
  return {
    id: 'yo',
    nombre: 'Sofía Cobranza',
    correo: 'sofia@islasgower.mx',
    papeles,
    expiraEn: '2026-12-23T22:00:00Z',
  }
}

function renderizar(papeles: Papel[], rutaInicial = '/cobranza') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles))

  const rootRoute = createRootRoute()
  const privadoRoute = createRoute({ getParentRoute: () => rootRoute, id: '_privado' })
  const rutaCobranza = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/cobranza',
    validateSearch: (search: Record<string, unknown>) => ({
      seccion: search.seccion === 'catalogo' || search.seccion === 'cargos' ? search.seccion : undefined,
    }),
    component: PaginaCobranza,
  })
  const history = createMemoryHistory({ initialEntries: [rutaInicial] })
  const router = createRouter({
    routeTree: rootRoute.addChildren([privadoRoute.addChildren([rutaCobranza])]),
    history,
  })

  return {
    router,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  }
}

const PLAN_BASICO = {
  id: 'plan-1',
  nombre: 'Básico',
  minimoFraccionamientos: 1,
  maximoFraccionamientos: 1,
  incluyeGuardias: false,
  precioVigente: { precioEnCentavos: 485000, vigenteDesde: '2026-01-01', vigenteHasta: null },
}

const PAQUETE_CENTINELA = {
  id: 'paq-1',
  nombre: 'Centinela',
  precioVigente: { precioEnCentavos: 120000, vigenteDesde: '2026-01-01', vigenteHasta: null },
}

describe('PaginaCobranza', () => {
  it('muestra sin permiso a un papel no autorizado sin consultar el catálogo', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/planes`, () => {
        llamadas += 1
        return HttpResponse.json([])
      }),
      http.get(`${baseUrl}/empresa/paquetes`, () => {
        llamadas += 1
        return HttpResponse.json([])
      }),
    )

    renderizar(['tecnico'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('permite a operación ver planes y paquetes sin botones de edición ni pestaña de cargos', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/planes`, () => HttpResponse.json([PLAN_BASICO])),
      http.get(`${baseUrl}/empresa/paquetes`, () => HttpResponse.json([PAQUETE_CENTINELA])),
    )

    renderizar(['operacion'])

    expect(await screen.findByText('Básico', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.getByText('Centinela')).toBeInTheDocument()
    expect(screen.getByText('$4,850.00')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nuevo plan/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nuevo paquete/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Cambiar precio/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: /Cargos/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Registrar pago/i })).not.toBeInTheDocument()
  })

  it('muestra errores con reintento y estado vacío en planes y paquetes', async () => {
    let intentos = 0
    server.use(
      http.get(`${baseUrl}/empresa/planes`, () => {
        intentos += 1
        if (intentos === 1) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json([])
      }),
      http.get(`${baseUrl}/empresa/paquetes`, () => HttpResponse.json([])),
    )

    const user = userEvent.setup()
    renderizar(['cobranza'])

    expect(await screen.findByText('Sin paquetes registrados')).toBeInTheDocument()
    await user.click(await screen.findByRole('button', { name: /Reintentar/i }))
    expect(await screen.findByText('Sin planes registrados')).toBeInTheDocument()
  })

  it('cambia entre Planes y paquetes y Cargos mostrando los botones de maqueta solo en Cargos', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/planes`, () => HttpResponse.json([PLAN_BASICO])),
      http.get(`${baseUrl}/empresa/paquetes`, () => HttpResponse.json([PAQUETE_CENTINELA])),
    )

    const user = userEvent.setup()
    const { router } = renderizar(['cobranza'])

    expect(await screen.findByText('Básico', {}, { timeout: 3000 })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Registrar pago/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nuevo cargo/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('tab', { name: /Cargos/i }))

    expect(await screen.findByRole('button', { name: /Registrar pago/i })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Nuevo cargo/i })).toBeInTheDocument()
    expect(screen.getAllByLabelText('Datos de prueba').length).toBeGreaterThan(0)
    expect(router.state.location.search).toEqual({ seccion: 'cargos' })
  })

  it('da de alta un plan, maneja código inválido y errores de campo en precio', async () => {
    const toastSpy = vi.spyOn(toast, 'success')
    let intentos = 0
    server.use(
      http.get(`${baseUrl}/empresa/planes`, () => HttpResponse.json([])),
      http.get(`${baseUrl}/empresa/paquetes`, () => HttpResponse.json([])),
      http.post(`${baseUrl}/empresa/planes`, () => {
        intentos += 1
        if (intentos === 1) {
          return problemHttpResponse(401, 'codigo-invalido', { detail: 'Código incorrecto.' })
        }
        if (intentos === 2) {
          return problemHttpResponse(422, 'validacion', {
            errores: [{ campo: 'precioEnCentavos', mensaje: 'El monto rebasa el límite permitido.' }],
          })
        }
        return HttpResponse.json(
          {
            id: 'plan-2',
            nombre: 'Plus',
            minimoFraccionamientos: 2,
            maximoFraccionamientos: 2,
            incluyeGuardias: true,
            precioVigente: { precioEnCentavos: 890000, vigenteDesde: '2026-12-23', vigenteHasta: null },
          },
          { status: 201 },
        )
      }),
    )

    const user = userEvent.setup()
    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: /Nuevo plan/i }))
    await user.type(screen.getByLabelText(/Nombre del plan/i), 'Plus')
    await user.type(screen.getByLabelText(/Mínimo de fraccionamientos/i), '2')
    await user.type(screen.getByLabelText(/Máximo de fraccionamientos/i), '2')
    const campoPrecio = screen.getByLabelText(/Precio vigente/i)
    await user.type(campoPrecio, '8900')
    await user.click(screen.getByLabelText(/Incluye guardias/i))
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '000000')
    await user.click(screen.getByRole('button', { name: 'Registrar plan' }))

    expect(await screen.findByText('Código incorrecto.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoCodigo).toHaveFocus())

    await user.type(campoCodigo, '111111')
    await user.click(screen.getByRole('button', { name: 'Registrar plan' }))

    expect(await screen.findByText('El monto rebasa el límite permitido.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoPrecio).toHaveFocus())

    await user.type(campoCodigo, '123456')
    await user.click(screen.getByRole('button', { name: 'Registrar plan' }))

    await waitFor(() => expect(toastSpy).toHaveBeenCalledWith('Plan registrado: Plus'))
    toastSpy.mockRestore()
  })

  it('valida que el nuevo precio sea distinto antes de llamar al API y guarda el cambio de paquete', async () => {
    let llamadasPatch = 0
    server.use(
      http.get(`${baseUrl}/empresa/planes`, () => HttpResponse.json([PLAN_BASICO])),
      http.get(`${baseUrl}/empresa/paquetes`, () => HttpResponse.json([PAQUETE_CENTINELA])),
      http.patch(`${baseUrl}/empresa/paquetes/paq-1`, () => {
        llamadasPatch += 1
        return HttpResponse.json({
          ...PAQUETE_CENTINELA,
          precioVigente: { precioEnCentavos: 150000, vigenteDesde: '2026-12-23', vigenteHasta: null },
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['cobranza'])

    const botonesCambiar = await screen.findAllByRole('button', { name: /Cambiar precio/i })
    await user.click(botonesCambiar[1]!)

    const campoPrecio = screen.getByLabelText(/Nuevo precio/i)
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '123456')
    await user.click(screen.getByRole('button', { name: 'Guardar precio' }))

    expect(await screen.findByText('Ingrese un precio distinto al vigente.')).toBeInTheDocument()
    expect(llamadasPatch).toBe(0)

    await user.clear(campoPrecio)
    await user.type(campoPrecio, '1500')
    await user.click(screen.getByRole('button', { name: 'Guardar precio' }))

    await waitFor(() => expect(llamadasPatch).toBe(1))
  })
})
