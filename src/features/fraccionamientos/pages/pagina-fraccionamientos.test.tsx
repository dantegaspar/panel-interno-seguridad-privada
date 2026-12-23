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
  const history = createMemoryHistory({ initialEntries: [rutaInicial] })
  const router = createRouter({
    routeTree: rootRoute.addChildren([privadoRoute.addChildren([rutaFracc])]),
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

const FICHA_VACIA = {
  fraccionamiento: {
    id: 'f-1',
    nombre: 'Bosques del Valle',
    domicilio: {
      calle: 'Av. Juárez',
      numeroExterior: '45',
      numeroInterior: null,
      colonia: 'Centro',
      codigoPostal: '72000',
      municipio: 'Puebla',
      entidadFederativaClave: '21',
    },
    zonaHoraria: 'America/Mexico_City',
    estaActivo: true,
    creadoEn: '2026-10-01T15:00:00Z',
    actualizadoEn: '2026-10-01T15:00:00Z',
    tienePerimetro: true,
  },
  cliente: null,
  administradores: [],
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

  it('muestra el listado sin columnas de maqueta ni buscador ni botón Nuevo fraccionamiento', async () => {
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

    expect(await screen.findByText('Bosques del Valle')).toBeInTheDocument()
    expect(screen.getByText('Sin cliente · Puebla')).toBeInTheDocument()
    expect(screen.queryByRole('searchbox')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nuevo fraccionamiento/i })).not.toBeInTheDocument()
    expect(screen.queryByText('Casetas')).not.toBeInTheDocument()
    expect(screen.queryByText('Guardias hoy')).not.toBeInTheDocument()
  })

  it('oculta acciones de administrador al papel soporte', async () => {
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
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => HttpResponse.json(FICHA_VACIA)),
    )
    const user = userEvent.setup()
    renderizar(['soporte'])

    await user.click(await screen.findByRole('button', { name: /Bosques del Valle/i }))

    expect(await screen.findByText('America/Mexico_City')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Agregar administrador/i })).not.toBeInTheDocument()
  })

  it('mantiene abierto el diálogo ante codigo-invalido, vacía el código y avisa si correoEnviado es falso', async () => {
    const avisoSpy = vi.spyOn(toast, 'warning')
    let intentos = 0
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
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => HttpResponse.json(FICHA_VACIA)),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/administradores`, () => {
        intentos += 1
        if (intentos === 1) {
          return problemHttpResponse(401, 'codigo-invalido', { detail: 'El código no es válido.' })
        }
        return HttpResponse.json({ id: 'a-1', correoEnviado: false }, { status: 201 })
      }),
    )
    const user = userEvent.setup()
    renderizar(['operacion'])

    await user.click(await screen.findByRole('button', { name: /Bosques del Valle/i }))
    await user.click(await screen.findByRole('button', { name: /Agregar administrador/i }))

    await user.type(screen.getByLabelText(/Nombre completo/i), 'Laura Pérez')
    await user.type(screen.getByLabelText(/Correo electrónico/i), 'laura@bosques.mx')
    await user.type(screen.getByLabelText(/Teléfono/i), '2221234567')
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '000000')
    await user.click(screen.getByRole('button', { name: 'Agregar administrador' }))

    expect(await screen.findByText('El código no es válido.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    expect(campoCodigo).toHaveAttribute('aria-invalid', 'true')
    await waitFor(() => expect(campoCodigo).toHaveFocus())

    await user.type(campoCodigo, '123456')
    await user.click(screen.getByRole('button', { name: 'Agregar administrador' }))

    await waitFor(() =>
      expect(avisoSpy).toHaveBeenCalledWith(
        'Administrador agregado, pero el correo no salió',
        expect.anything(),
      ),
    )
    avisoSpy.mockRestore()
  })

  it('muestra aviso al dar de baja al último administrador', async () => {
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
          porPagina: 20,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () =>
        HttpResponse.json({
          ...FICHA_VACIA,
          administradores: [
            {
              id: 'a-1',
              nombre: 'Mario Soto',
              correo: 'mario@bosques.mx',
              puedeGestionarListaRestringida: true,
              tieneDobleFactor: true,
              desde: '2026-10-03T18:00:00Z',
            },
          ],
        }),
      ),
    )
    const user = userEvent.setup()
    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: /Bosques del Valle/i }))
    expect(await screen.findByText('Mario Soto')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Agregar administrador/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Dar de baja' }))

    expect(await screen.findByText(/último administrador vigente/i)).toBeInTheDocument()
  })

  it('enfoca el teléfono tras un 422 con error en telefono y vacía el código', async () => {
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
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => HttpResponse.json(FICHA_VACIA)),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/administradores`, () =>
        problemHttpResponse(422, 'validacion', {
          errores: [{ campo: 'telefono', mensaje: 'El teléfono no es válido.' }],
        }),
      ),
    )
    const user = userEvent.setup()
    renderizar(['operacion'])

    await user.click(await screen.findByRole('button', { name: /Bosques del Valle/i }))
    await user.click(await screen.findByRole('button', { name: /Agregar administrador/i }))

    await user.type(screen.getByLabelText(/Nombre completo/i), 'Laura Pérez')
    await user.type(screen.getByLabelText(/Correo electrónico/i), 'laura@bosques.mx')
    const campoTelefono = screen.getByLabelText(/Teléfono/i)
    await user.type(campoTelefono, '2221234567')
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '123456')
    await user.click(screen.getByRole('button', { name: 'Agregar administrador' }))

    expect(await screen.findByText('El teléfono no es válido.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoTelefono).toHaveFocus())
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
