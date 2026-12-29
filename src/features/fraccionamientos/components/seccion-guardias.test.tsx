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

import { SeccionGuardias } from './seccion-guardias'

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

function renderizar(papeles: Papel[], fraccionamientoId = 'f-1') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles))
  const rutaRaiz = createRootRoute()
  const rutaSeccion = createRoute({
    getParentRoute: () => rutaRaiz,
    path: '/',
    component: () => <SeccionGuardias fraccionamientoId={fraccionamientoId} />,
  })
  const rutaGuardias = createRoute({ getParentRoute: () => rutaRaiz, path: '/guardias' })
  const router = createRouter({
    routeTree: rutaRaiz.addChildren([rutaSeccion, rutaGuardias]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router as never} />
    </QueryClientProvider>,
  )
}

describe('SeccionGuardias', () => {
  it('bloquea papeles sin permiso sin hacer peticiones', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/guardias`, () => {
        llamadas += 1
        return HttpResponse.json({ guardias: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )

    renderizar(['tecnico'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('muestra vacío y error con reintento', async () => {
    let fallo = true
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/guardias`, () => {
        if (fallo) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({ guardias: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )

    const user = userEvent.setup()
    renderizar(['soporte'])

    expect(await screen.findByRole('button', { name: /Reintentar/i })).toBeInTheDocument()
    fallo = false
    await user.click(screen.getByRole('button', { name: /Reintentar/i }))

    expect(await screen.findByText('Sin guardias vigentes')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Asignar desde Plantilla' })).not.toBeInTheDocument()
  })

  it('muestra guardias vigentes, abre ficha y restablece PIN enseñándolo una sola vez', async () => {
    const avisoSpy = vi.spyOn(toast, 'success')
    let intentosPin = 0

    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/guardias`, () =>
        HttpResponse.json({
          guardias: [
            {
              id: 'g-1',
              nombre: 'Marco Ruiz',
              tieneCuenta: true,
              estaVigente: true,
              creadoEn: '2026-08-01T14:00:00Z',
              estaEnLaPlantilla: true,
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
          nombre: 'Marco Ruiz',
          tieneCuenta: true,
          estaVigente: true,
          creadoEn: '2026-08-01T14:00:00Z',
          estaEnLaPlantilla: true,
        }),
      ),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/guardias/g-1/restablecer-pin`, () => {
        intentosPin += 1
        if (intentosPin === 1) {
          return problemHttpResponse(401, 'codigo-invalido', { detail: 'Código inválido.' })
        }
        return HttpResponse.json({
          id: 'g-1',
          nombre: 'Marco Ruiz',
          tieneCuenta: true,
          estaVigente: true,
          creadoEn: '2026-08-01T14:00:00Z',
          pin: '739104',
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['coordinacion_guardias'])

    expect(await screen.findByText('Marco Ruiz')).toBeInTheDocument()
    expect(screen.getByText('En plantilla')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Asignar desde Plantilla' })).toHaveAttribute(
      'href',
      '/guardias?seccion=plantilla',
    )

    await user.click(screen.getByRole('button', { name: 'Ver ficha' }))
    expect(await screen.findByText('Ficha del guardia')).toBeInTheDocument()
    await user.keyboard('{Escape}')

    await user.click(screen.getByRole('button', { name: 'Restablecer PIN' }))
    const campoCodigo = await screen.findByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '000000')
    await user.click(screen.getByRole('button', { name: 'Restablecer PIN' }))

    expect(await screen.findByText('Código inválido.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoCodigo).toHaveFocus())

    await user.type(campoCodigo, '123456')
    await user.click(screen.getByRole('button', { name: 'Restablecer PIN' }))

    expect(await screen.findByText('739104')).toBeInTheDocument()
    expect(screen.getByText(/El PIN anterior dejó de servir/i)).toBeInTheDocument()
    expect(avisoSpy).toHaveBeenCalledWith('PIN restablecido: Marco Ruiz')
    expect(avisoSpy).not.toHaveBeenCalledWith(expect.stringContaining('739104'))

    // El PIN se muestra una sola vez: Escape no lo cierra.
    await user.keyboard('{Escape}')
    expect(screen.getByText('739104')).toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'Cerrar' })[0]!)
    await waitFor(() => expect(screen.queryByText('739104')).not.toBeInTheDocument())

    avisoSpy.mockRestore()
  })
})
