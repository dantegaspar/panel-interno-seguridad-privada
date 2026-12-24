import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'
import type { Papel, Sesion } from '@/entities/sesion/types'
import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'

import { PaginaGuardias } from './pagina-guardias'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

function sesionCon(papeles: Papel[]): Sesion {
  return {
    id: 'yo',
    nombre: 'Carlos Coordinación',
    correo: 'coord@islasgower.mx',
    papeles,
    expiraEn: '2026-12-23T22:00:00Z',
  }
}

function renderizar(papeles: Papel[], rutaInicial = '/guardias') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles))

  const rootRoute = createRootRoute()
  const privadoRoute = createRoute({ getParentRoute: () => rootRoute, id: '_privado' })
  const rutaGuardias = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/guardias',
    validateSearch: (search: Record<string, unknown>) => ({
      seccion: search.seccion === 'retiros' || search.seccion === 'plantilla' ? search.seccion : undefined,
      pagina: typeof search.pagina === 'number' ? search.pagina : undefined,
    }),
    component: PaginaGuardias,
  })
  const history = createMemoryHistory({ initialEntries: [rutaInicial] })
  const router = createRouter({
    routeTree: rootRoute.addChildren([privadoRoute.addChildren([rutaGuardias])]),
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

describe('PaginaGuardias', () => {
  it('bloquea papeles sin permiso sin consultar retiros ni fraccionamientos', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/retiros-guardia`, () => {
        llamadas += 1
        return HttpResponse.json({ retiros: [], pagina: 1, porPagina: 20, total: 0 })
      }),
      http.get(`${baseUrl}/empresa/fraccionamientos`, () => {
        llamadas += 1
        return HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 50, total: 0 })
      }),
    )

    renderizar(['soporte'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('muestra retiros por omisión, abre ficha del guardia y oculta Nuevo guardia fuera de plantilla', async () => {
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
      http.get(`${baseUrl}/empresa/retiros-guardia`, () =>
        HttpResponse.json({
          retiros: [
            {
              id: 'ret-1',
              fraccionamientoId: 'f-1',
              guardiaId: 'g-1',
              motivo: 'conducta',
              detalle: 'Incidente reportado en caseta.',
              retiradoEn: '2026-12-10T18:30:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/guardias/g-1`, () =>
        HttpResponse.json({
          id: 'g-1',
          nombre: 'Pedro López',
          tieneCuenta: true,
          estaVigente: false,
          creadoEn: '2026-08-01T14:00:00Z',
          estaEnLaPlantilla: true,
        }),
      ),
    )

    const user = userEvent.setup()
    renderizar(['coordinacion_guardias'])

    expect(await screen.findByText('Bosques del Valle')).toBeInTheDocument()
    expect(screen.getByText('Conducta')).toBeInTheDocument()
    expect(screen.getByText('Incidente reportado en caseta.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nuevo guardia/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ver ficha' }))
    expect(await screen.findByText('Pedro López')).toBeInTheDocument()
    expect(screen.getByText('Dado de baja')).toBeInTheDocument()
    expect(screen.getByText('En plantilla')).toBeInTheDocument()
  })

  it('muestra error con reintento y estado vacío en retiros', async () => {
    let fallo = true
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
        HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 50, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/retiros-guardia`, () => {
        if (fallo) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({ retiros: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )

    const user = userEvent.setup()
    renderizar(['direccion'])

    expect(await screen.findByRole('button', { name: /Reintentar/i })).toBeInTheDocument()
    fallo = false
    await user.click(screen.getByRole('button', { name: /Reintentar/i }))

    expect(await screen.findByText('Sin retiros registrados')).toBeInTheDocument()
  })

  it('permite cambiar a la pestaña Plantilla y muestra Nuevo guardia y la marca de prueba', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
        HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 50, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/retiros-guardia`, () =>
        HttpResponse.json({ retiros: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
    )

    const user = userEvent.setup()
    const { router } = renderizar(['direccion'])

    await user.click(await screen.findByRole('tab', { name: /Plantilla/i }))

    expect(await screen.findByRole('button', { name: /Nuevo guardia/i })).toBeInTheDocument()
    expect(router.state.location.search).toEqual({ seccion: 'plantilla' })
  })

  it('redirige con replace si la página de retiros está fuera de rango', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
        HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 50, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/retiros-guardia`, ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? '1')
        if (pagina === 2) {
          return HttpResponse.json({
            retiros: [
              {
                id: 'ret-21',
                fraccionamientoId: 'f-desconocido',
                guardiaId: 'g-21',
                motivo: 'otro',
                detalle: 'Motivo final.',
                retiradoEn: '2026-12-10T18:30:00Z',
              },
            ],
            pagina: 2,
            porPagina: 20,
            total: 21,
          })
        }
        return HttpResponse.json({ retiros: [], pagina, porPagina: 20, total: 21 })
      }),
    )

    const { router, history } = renderizar(['direccion'], '/guardias?pagina=99')

    expect(await screen.findByText('Motivo final.')).toBeInTheDocument()
    expect(screen.queryByText('f-desconocido')).not.toBeInTheDocument()
    expect(router.state.location.search).toEqual({ pagina: 2 })
    expect(history.length).toBe(1)
  })
})
