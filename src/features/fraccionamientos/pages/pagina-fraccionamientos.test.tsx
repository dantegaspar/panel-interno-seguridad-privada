import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'
import type { Papel, Sesion } from '@/entities/sesion/types'
import { createMswServer } from '@/lib/testing/msw-server'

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
})
