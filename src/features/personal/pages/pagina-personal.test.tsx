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

import { PaginaPersonal } from './pagina-personal'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

function sesionCon(papeles: Papel[], id = 'yo'): Sesion {
  return {
    id,
    nombre: 'Ana Dirección',
    correo: 'ana@islasgower.mx',
    papeles,
    expiraEn: '2026-12-22T22:00:00Z',
  }
}

function renderizar(papeles: Papel[], id = 'yo', rutaInicial = '/personal') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles, id))

  const rootRoute = createRootRoute()
  const privadoRoute = createRoute({ getParentRoute: () => rootRoute, id: '_privado' })
  const rutaPersonal = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/personal',
    validateSearch: (search: Record<string, unknown>) => ({
      pagina: typeof search.pagina === 'number' ? search.pagina : undefined,
    }),
    component: PaginaPersonal,
  })
  const history = createMemoryHistory({ initialEntries: [rutaInicial] })
  const router = createRouter({
    routeTree: rootRoute.addChildren([privadoRoute.addChildren([rutaPersonal])]),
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

describe('PaginaPersonal', () => {
  it('restringe la sección únicamente a dirección y no consulta el listado para otros papeles', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/personal`, () => {
        llamadas += 1
        return HttpResponse.json({ personal: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )

    renderizar(['operacion'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Dar de alta/i })).not.toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('no ofrece Dar de baja para uno mismo pero sí para otras personas', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/personal`, () =>
        HttpResponse.json({
          personal: [
            {
              id: 'yo',
              nombre: 'Ana Dirección',
              correo: 'ana@islasgower.mx',
              papeles: ['direccion'],
              altaEn: '2026-09-01T15:00:00Z',
            },
            {
              id: 'p-2',
              nombre: null,
              correo: 'nuevo@islasgower.mx',
              papeles: ['soporte'],
              altaEn: '2026-10-01T15:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 2,
        }),
      ),
    )
    const user = userEvent.setup()
    renderizar(['direccion'], 'yo')

    expect(await screen.findByText('Ana Dirección')).toBeInTheDocument()
    expect(screen.getByText('Sin nombre')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Acciones de Ana Dirección' }))
    expect(await screen.findByRole('menuitem', { name: 'Cambiar papeles' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: 'Dar de baja' })).not.toBeInTheDocument()

    await user.keyboard('{Escape}')
    await user.click(screen.getByRole('button', { name: 'Acciones de Sin nombre' }))
    expect(await screen.findByRole('menuitem', { name: 'Dar de baja' })).toBeInTheDocument()
  })

  it('invalida la sesión al cambiar los propios papeles', async () => {
    let sesionConsultada = false
    server.use(
      http.get(`${baseUrl}/empresa/personal`, () =>
        HttpResponse.json({
          personal: [
            {
              id: 'yo',
              nombre: 'Ana Dirección',
              correo: 'ana@islasgower.mx',
              papeles: ['direccion'],
              altaEn: '2026-09-01T15:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.put(`${baseUrl}/empresa/personal/yo/papeles`, () =>
        HttpResponse.json({ id: 'yo', papeles: ['direccion', 'operacion'] }),
      ),
      http.get(`${baseUrl}/empresa/sesion`, () => {
        sesionConsultada = true
        return HttpResponse.json(sesionCon(['direccion', 'operacion'], 'yo'))
      }),
    )
    const user = userEvent.setup()
    renderizar(['direccion'], 'yo')

    await user.click(await screen.findByRole('button', { name: 'Acciones de Ana Dirección' }))
    await user.click(await screen.findByRole('menuitem', { name: 'Cambiar papeles' }))

    await user.click(screen.getByLabelText('Operación'))
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Guardar papeles' }))

    await waitFor(() => expect(sesionConsultada).toBe(true))
  })

  it('distingue yaTieneContrasena y correoEnviado al dar de alta y vacía el código al fallar', async () => {
    const avisoSpy = vi.spyOn(toast, 'success')
    let intentos = 0
    server.use(
      http.get(`${baseUrl}/empresa/personal`, () =>
        HttpResponse.json({ personal: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.post(`${baseUrl}/empresa/personal`, () => {
        intentos += 1
        if (intentos === 1) {
          return problemHttpResponse(401, 'codigo-invalido', { detail: 'Código incorrecto.' })
        }
        return HttpResponse.json(
          { id: 'p-9', papeles: ['tecnico'], yaTieneContrasena: true, correoEnviado: true },
          { status: 201 },
        )
      }),
    )
    const user = userEvent.setup()
    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: /Dar de alta/i }))
    await user.type(screen.getByLabelText(/Nombre completo/i), 'Luis Vega')
    await user.type(screen.getByLabelText(/Correo electrónico/i), 'luis@islasgower.mx')
    await user.type(screen.getByLabelText(/Teléfono/i), '2229876543')
    await user.click(screen.getByLabelText('Técnico'))
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '000000')
    await user.click(screen.getByRole('button', { name: 'Dar de alta' }))

    expect(await screen.findByText('Código incorrecto.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoCodigo).toHaveFocus())

    await user.type(campoCodigo, '654321')
    await user.click(screen.getByRole('button', { name: 'Dar de alta' }))

    await waitFor(() =>
      expect(avisoSpy).toHaveBeenCalledWith(
        'Alta registrada: Luis Vega',
        expect.objectContaining({
          description: expect.stringContaining('ya tiene contraseña'),
        }),
      ),
    )
    avisoSpy.mockRestore()
  })

  it('enfoca el teléfono tras un 422 con error en telefono y vacía el código', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/personal`, () =>
        HttpResponse.json({ personal: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.post(`${baseUrl}/empresa/personal`, () =>
        problemHttpResponse(422, 'validacion', {
          errores: [{ campo: 'telefono', mensaje: 'El teléfono ya existe.' }],
        }),
      ),
    )
    const user = userEvent.setup()
    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: /Dar de alta/i }))
    await user.type(screen.getByLabelText(/Nombre completo/i), 'Luis Vega')
    await user.type(screen.getByLabelText(/Correo electrónico/i), 'luis@islasgower.mx')
    const campoTelefono = screen.getByLabelText(/Teléfono/i)
    await user.type(campoTelefono, '2229876543')
    await user.click(screen.getByLabelText('Técnico'))
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '123456')
    await user.click(screen.getByRole('button', { name: 'Dar de alta' }))

    expect(await screen.findByText('El teléfono ya existe.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoTelefono).toHaveFocus())
  })

  it('redirige con replace a la última página si la URL pide una página fuera de rango', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/personal`, ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? '1')
        if (pagina === 2) {
          return HttpResponse.json({
            personal: [
              {
                id: 'p-21',
                nombre: 'Marta Ruiz',
                correo: 'marta@islasgower.mx',
                papeles: ['soporte'],
                altaEn: '2026-10-01T15:00:00Z',
              },
            ],
            pagina: 2,
            porPagina: 20,
            total: 21,
          })
        }
        return HttpResponse.json({ personal: [], pagina, porPagina: 20, total: 21 })
      }),
    )

    const { router, history } = renderizar(['direccion'], 'yo', '/personal?pagina=99')

    expect(await screen.findByText('Marta Ruiz')).toBeInTheDocument()
    expect(screen.queryByText('Sin personal registrado')).not.toBeInTheDocument()
    expect(router.state.location.search).toEqual({ pagina: 2 })
    expect(history.length).toBe(1)
  })

  it('muestra el estado vacío solo cuando el total es cero', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/personal`, () =>
        HttpResponse.json({ personal: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
    )

    renderizar(['direccion'], 'yo', '/personal')

    expect(await screen.findByText('Sin personal registrado')).toBeInTheDocument()
  })
})
