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
import { describe, expect, it } from 'vitest'

import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'
import type { Papel, Sesion } from '@/entities/sesion/types'
import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'
import { elegirOpcion } from '@/testing/select'

import { PaginaBitacora } from './pagina-bitacora'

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

function mockCatalogos() {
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
            administradoresVigentes: 1,
            cliente: null,
          },
        ],
        pagina: 1,
        porPagina: 50,
        total: 1,
      }),
    ),
    http.get(`${baseUrl}/empresa/personal`, () =>
      HttpResponse.json({
        personal: [
          {
            id: 'p-1',
            nombre: 'Ana Dirección',
            correo: 'ana@islasgower.mx',
            papeles: ['direccion'],
            altaEn: '2026-09-01T15:00:00Z',
          },
        ],
        pagina: 1,
        porPagina: 50,
        total: 1,
      }),
    ),
  )
}

function renderizar(papeles: Papel[], rutaInicial = '/bitacora') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles))

  const rootRoute = createRootRoute()
  const privadoRoute = createRoute({ getParentRoute: () => rootRoute, id: '_privado' })
  const rutaBitacora = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/bitacora',
    validateSearch: (search: Record<string, unknown>) => ({
      pagina: typeof search.pagina === 'number' ? search.pagina : undefined,
      desde: typeof search.desde === 'string' ? search.desde : undefined,
      hasta: typeof search.hasta === 'string' ? search.hasta : undefined,
      fraccionamientoId: typeof search.fraccionamientoId === 'string' ? search.fraccionamientoId : undefined,
      personalId: typeof search.personalId === 'string' ? search.personalId : undefined,
      accion: typeof search.accion === 'string' ? search.accion : undefined,
    }),
    component: PaginaBitacora,
  })
  const history = createMemoryHistory({ initialEntries: [rutaInicial] })
  const router = createRouter({
    routeTree: rootRoute.addChildren([privadoRoute.addChildren([rutaBitacora])]),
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

describe('PaginaBitacora', () => {
  it('restringe la sección a dirección sin lanzar consultas para otros papeles', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/acciones`, () => {
        llamadas += 1
        return HttpResponse.json({
          acciones: [],
          pagina: 1,
          porPagina: 20,
          total: 0,
          desde: '2026-12-17',
          hasta: '2026-12-23',
        })
      }),
    )

    renderizar(['soporte'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('resuelve nombres, oculta ids desconocidos, traduce acciones y avisa de los últimos 7 días', async () => {
    mockCatalogos()
    server.use(
      http.get(`${baseUrl}/empresa/acciones`, () =>
        HttpResponse.json({
          acciones: [
            {
              id: 'acc-1',
              ocurridaEn: '2026-12-22T18:00:00Z',
              personalId: 'p-1',
              papel: 'direccion',
              accion: 'restablecimiento_pin_guardia',
              clienteId: null,
              fraccionamientoId: 'f-1',
              afectado: { tabla: 'personas.guardias', id: 'g-1' },
              cambioDePapeles: null,
              motivo: null,
            },
            {
              id: 'acc-2',
              ocurridaEn: '2026-12-21T12:00:00Z',
              personalId: 'p-desconocida',
              papel: 'soporte',
              accion: 'busqueda_residente',
              clienteId: null,
              fraccionamientoId: 'f-desconocido',
              afectado: null,
              cambioDePapeles: null,
              motivo: { clave: 'perdio_su_telefono', texto: 'Apoyo telefónico.' },
            },
            {
              id: 'acc-3',
              ocurridaEn: '2026-12-20T09:00:00Z',
              personalId: null,
              papel: null,
              accion: 'primera_direccion_por_consola',
              clienteId: null,
              fraccionamientoId: null,
              afectado: null,
              cambioDePapeles: null,
              motivo: null,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 3,
          desde: '2026-12-17',
          hasta: '2026-12-23',
        }),
      ),
    )

    renderizar(['direccion'])

    expect(await screen.findByText('Consola interna')).toBeInTheDocument()
    expect(
      screen.getByText(
        'Sin fechas se muestran los últimos 7 días (incluido hoy), en hora de la Ciudad de México.',
      ),
    ).toBeInTheDocument()
    expect(screen.getAllByText('Restablecimiento de PIN de guardia').length).toBeGreaterThanOrEqual(2)
    expect(screen.getByText('Persona del personal')).toBeInTheDocument()
    expect(screen.queryByText('p-desconocida')).not.toBeInTheDocument()
    expect(screen.queryByText('f-desconocido')).not.toBeInTheDocument()
  })

  it('valida el tope de 93 días y el orden de fechas antes de actualizar la URL', async () => {
    mockCatalogos()
    server.use(
      http.get(`${baseUrl}/empresa/acciones`, () =>
        HttpResponse.json({
          acciones: [],
          pagina: 1,
          porPagina: 20,
          total: 0,
          desde: '2026-12-17',
          hasta: '2026-12-23',
        }),
      ),
    )

    const user = userEvent.setup()
    const { router } = renderizar(['direccion'])

    expect(await screen.findByText('Sin acciones registradas')).toBeInTheDocument()

    await user.type(screen.getByLabelText('Desde'), '2026-01-01')
    await user.type(screen.getByLabelText('Hasta'), '2026-06-01')
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }))

    expect(await screen.findByText('El rango de fechas no puede pasar de 93 días.')).toBeInTheDocument()
    expect(router.state.location.search).toEqual({})

    await user.clear(screen.getByLabelText('Desde'))
    await user.clear(screen.getByLabelText('Hasta'))
    await user.type(screen.getByLabelText('Desde'), '2026-12-10')
    await user.type(screen.getByLabelText('Hasta'), '2026-12-20')
    await user.click(screen.getByRole('button', { name: 'Aplicar filtros' }))

    await waitFor(() =>
      expect(router.state.location.search).toEqual({ desde: '2026-12-10', hasta: '2026-12-20' }),
    )
  })

  it('muestra error con reintento cuando falla la consulta', async () => {
    mockCatalogos()
    let fallo = true
    server.use(
      http.get(`${baseUrl}/empresa/acciones`, () => {
        if (fallo) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({
          acciones: [],
          pagina: 1,
          porPagina: 20,
          total: 0,
          desde: '2026-12-17',
          hasta: '2026-12-23',
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['direccion'])

    expect(await screen.findByRole('button', { name: /Reintentar/i })).toBeInTheDocument()
    fallo = false
    await user.click(screen.getByRole('button', { name: /Reintentar/i }))

    expect(await screen.findByText('Sin acciones registradas')).toBeInTheDocument()
  })

  it('limpia filtros escritos sin aplicar y trae todas las páginas del personal', async () => {
    const urlsPersonal: string[] = []
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
        HttpResponse.json({
          fraccionamientos: [],
          pagina: 1,
          porPagina: 50,
          total: 0,
        }),
      ),
      http.get(`${baseUrl}/empresa/personal`, ({ request }) => {
        urlsPersonal.push(request.url)
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? '1')
        if (pagina === 1) {
          return HttpResponse.json({
            personal: [
              {
                id: 'p-1',
                nombre: 'Ana Dirección',
                correo: 'ana@islasgower.mx',
                papeles: ['direccion'],
                altaEn: '2026-09-01T15:00:00Z',
              },
            ],
            pagina: 1,
            porPagina: 50,
            total: 2,
          })
        }
        return HttpResponse.json({
          personal: [
            {
              id: 'p-2',
              nombre: 'Bruno Página Dos',
              correo: 'bruno@islasgower.mx',
              papeles: ['soporte'],
              altaEn: '2026-09-02T15:00:00Z',
            },
          ],
          pagina: 2,
          porPagina: 50,
          total: 2,
        })
      }),
      http.get(`${baseUrl}/empresa/acciones`, () =>
        HttpResponse.json({
          acciones: [],
          pagina: 1,
          porPagina: 20,
          total: 0,
          desde: '2026-12-17',
          hasta: '2026-12-23',
        }),
      ),
    )

    const user = userEvent.setup()
    renderizar(['direccion'])

    await waitFor(() =>
      expect(urlsPersonal).toEqual([
        `${baseUrl}/empresa/personal?pagina=1&porPagina=50`,
        `${baseUrl}/empresa/personal?pagina=2&porPagina=50`,
      ]),
    )

    const campoDesde = screen.getByLabelText('Desde')
    const selectorPersona = screen.getByLabelText('Persona')
    await user.type(campoDesde, '2026-01-01')
    await elegirOpcion(user, selectorPersona, 'Bruno Página Dos')
    await user.click(screen.getByRole('button', { name: 'Limpiar' }))

    expect(campoDesde).toHaveValue('')
    expect(selectorPersona).toHaveTextContent('Todas')
  })
})
