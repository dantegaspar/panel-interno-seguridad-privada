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

import { PaginaSoporte } from './pagina-soporte'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

function sesionCon(papeles: Papel[]): Sesion {
  return {
    id: 'yo',
    nombre: 'Luis Soporte',
    correo: 'soporte@islasgower.mx',
    papeles,
    expiraEn: '2026-12-23T22:00:00Z',
  }
}

function mockFraccionamientos() {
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
    http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () =>
      HttpResponse.json({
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
          permiteGuardiasPropios: false,
        },
        cliente: null,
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
}

function renderizar(papeles: Papel[]) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles))

  const rootRoute = createRootRoute()
  const privadoRoute = createRoute({ getParentRoute: () => rootRoute, id: '_privado' })
  const rutaSoporte = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/soporte',
    component: PaginaSoporte,
  })
  const router = createRouter({
    routeTree: rootRoute.addChildren([privadoRoute.addChildren([rutaSoporte])]),
    history: createMemoryHistory({ initialEntries: ['/soporte'] }),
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

describe('PaginaSoporte', () => {
  it('bloquea papeles sin permiso sin consultar fraccionamientos', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () => {
        llamadas += 1
        return HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 50, total: 0 })
      }),
    )

    renderizar(['cobranza'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('impide incluir el teléfono o 10 dígitos en el motivo y no pone el teléfono en la URL', async () => {
    mockFraccionamientos()
    let busquedas = 0
    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/residentes/busqueda`, () => {
        busquedas += 1
        return HttpResponse.json({
          residenteId: 'r-1',
          tipo: 'residente',
          vinculo: 'aprobado',
          dispositivoVinculadoDesde: null,
        })
      }),
    )
    const user = userEvent.setup()
    const { router } = renderizar(['soporte'])

    const selectorFracc = (await screen.findAllByLabelText(/Fraccionamiento/i))[0]!
    await waitFor(() => expect(selectorFracc).not.toBeDisabled())
    await elegirOpcion(user, selectorFracc, 'Bosques del Valle')
    await user.type(screen.getByLabelText(/Teléfono/i), '2221234567')
    await user.type(screen.getByLabelText(/Detalle del motivo/i), 'Llamó del 222 123 4567 pidiendo ayuda')
    await user.click(screen.getByRole('button', { name: 'Buscar cuenta' }))

    expect(
      await screen.findByText('El motivo no puede incluir el teléfono ni números de 10 dígitos.'),
    ).toBeInTheDocument()
    expect(busquedas).toBe(0)
    expect(router.state.location.href).not.toContain('2221234567')
  })

  it('muestra aviso cuando el residente no se encuentra y mapea errores de motivo.texto', async () => {
    mockFraccionamientos()
    let intento = 0
    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/residentes/busqueda`, () => {
        intento += 1
        if (intento === 1) {
          return problemHttpResponse(422, 'validacion', {
            errores: [{ campo: 'motivo.texto', mensaje: 'El detalle contiene datos personales.' }],
          })
        }
        return problemHttpResponse(404, 'residente-no-encontrado', { detail: 'No encontrado.' })
      }),
    )
    const user = userEvent.setup()
    renderizar(['soporte'])

    const selectorFracc = (await screen.findAllByLabelText(/Fraccionamiento/i))[0]!
    await waitFor(() => expect(selectorFracc).not.toBeDisabled())
    await elegirOpcion(user, selectorFracc, 'Bosques del Valle')
    await user.type(screen.getByLabelText(/Teléfono/i), '2221234567')
    await user.type(screen.getByLabelText(/Detalle del motivo/i), 'Perdió su celular el lunes')
    await user.click(screen.getByRole('button', { name: 'Buscar cuenta' }))

    expect(await screen.findByText('El detalle contiene datos personales.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Buscar cuenta' }))
    expect(await screen.findByText('No se encontró la cuenta')).toBeInTheDocument()
  })

  it('oculta cierre de sesiones si el vínculo está dado de baja y lo permite si está aprobado', async () => {
    mockFraccionamientos()
    const avisoSpy = vi.spyOn(toast, 'success')
    let vinculoActual: 'dado_de_baja' | 'aprobado' = 'dado_de_baja'
    let intentosCierre = 0

    server.use(
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/residentes/busqueda`, () =>
        HttpResponse.json({
          residenteId: 'r-1',
          tipo: 'propietario',
          vinculo: vinculoActual,
          dispositivoVinculadoDesde: '2026-11-10T18:00:00Z',
        }),
      ),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/residentes/r-1/cierre-sesiones`, () => {
        intentosCierre += 1
        if (intentosCierre === 1) {
          return problemHttpResponse(401, 'codigo-invalido', { detail: 'Código incorrecto.' })
        }
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    renderizar(['direccion'])

    const selectorFracc = (await screen.findAllByLabelText(/Fraccionamiento/i))[0]!
    await waitFor(() => expect(selectorFracc).not.toBeDisabled())
    await elegirOpcion(user, selectorFracc, 'Bosques del Valle')
    await user.type(screen.getByLabelText(/Teléfono/i), '5511223344')
    await user.type(screen.getByLabelText(/Detalle del motivo/i), 'A solicitud del titular de cuenta')
    await user.click(screen.getByRole('button', { name: 'Buscar cuenta' }))

    expect(await screen.findByText('Propietario')).toBeInTheDocument()
    expect(screen.getByText('Dado de baja')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Cerrar sesiones de las apps/i })).not.toBeInTheDocument()

    vinculoActual = 'aprobado'
    await user.click(screen.getByRole('button', { name: 'Buscar cuenta' }))
    const botonCerrar = await screen.findByRole('button', { name: /Cerrar sesiones de las apps/i })
    await user.click(botonCerrar)

    const dialogo = await screen.findByRole('dialog')
    expect(dialogo).toBeInTheDocument()
    await user.type(screen.getAllByLabelText(/Detalle del motivo/i)[1]!, 'Titular extravió su teléfono')
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '000000')
    await user.click(screen.getByRole('button', { name: 'Cerrar sesiones' }))

    expect(await screen.findByText('Código incorrecto.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoCodigo).toHaveFocus())

    await user.type(campoCodigo, '123456')
    await user.click(screen.getByRole('button', { name: 'Cerrar sesiones' }))

    await waitFor(() => expect(avisoSpy).toHaveBeenCalledWith('Sesiones de las aplicaciones cerradas'))
    avisoSpy.mockRestore()
  })

  it('atiende cuenta-del-personal en doble factor y enlace-reenviado-hace-poco y correoEnviado en reenvío', async () => {
    mockFraccionamientos()
    const avisoExito = vi.spyOn(toast, 'success')
    const avisoAlerta = vi.spyOn(toast, 'warning')
    let intentoEnlace = 0

    server.use(
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/administradores/a-1/doble-factor/restablecimiento`,
        () =>
          problemHttpResponse(409, 'cuenta-del-personal', {
            detail: 'La cuenta es de una persona vigente del personal.',
          }),
      ),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/administradores/a-1/enlace-contrasena`, () => {
        intentoEnlace += 1
        if (intentoEnlace === 1) {
          return problemHttpResponse(429, 'enlace-reenviado-hace-poco', {
            detail: 'Se pidió un enlace hace menos de un minuto.',
          })
        }
        return HttpResponse.json({ correoEnviado: false }, { status: 202 })
      }),
    )

    const user = userEvent.setup()
    renderizar(['soporte'])

    const selectorFracc = (await screen.findAllByLabelText(/Fraccionamiento/i))[1]!
    await waitFor(() => expect(selectorFracc).not.toBeDisabled())
    await elegirOpcion(user, selectorFracc, 'Bosques del Valle')
    await elegirOpcion(user, await screen.findByLabelText(/Administrador vigente/i), /Mario Soto/i)

    await user.click(screen.getByRole('button', { name: 'Restablecer doble factor' }))
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Restablecer doble factor' }))

    expect(await screen.findByText('La cuenta es de una persona vigente del personal.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    await user.click(screen.getByRole('button', { name: 'Reenviar enlace de contraseña' }))
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '123456')
    await user.click(screen.getByRole('button', { name: 'Reenviar enlace' }))

    expect(await screen.findByText('Se pidió un enlace hace menos de un minuto.')).toBeInTheDocument()
    await user.type(campoCodigo, '654321')
    await user.click(screen.getByRole('button', { name: 'Reenviar enlace' }))

    await waitFor(() =>
      expect(avisoAlerta).toHaveBeenCalledWith(
        'El correo con el enlace no salió',
        expect.objectContaining({ description: expect.stringContaining('después de un minuto') }),
      ),
    )

    avisoExito.mockRestore()
    avisoAlerta.mockRestore()
  })

  it('muestra error con reintento cuando falla la carga de fraccionamientos', async () => {
    let fallo = true
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () => {
        if (fallo) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({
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
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['soporte'])

    const botonReintentar = await screen.findByRole('button', { name: /Reintentar/i })
    fallo = false
    await user.click(botonReintentar)
    const selectores = screen.getAllByLabelText(/Fraccionamiento/i)
    await waitFor(() => expect(selectores[0]!).not.toBeDisabled())
    await waitFor(() => expect(selectores[1]!).not.toBeDisabled())
    await user.click(selectores[0]!)
    expect(await screen.findByRole('option', { name: 'Bosques del Valle' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await user.click(selectores[1]!)
    expect(await screen.findByRole('option', { name: 'Bosques del Valle' })).toBeInTheDocument()
  })
})
