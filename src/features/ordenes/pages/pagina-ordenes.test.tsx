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
import { toast } from 'sonner'
import { describe, expect, it, vi } from 'vitest'

import { equipoKeys } from '@/entities/equipo/hooks/equipo.keys'
import { fraccionamientosEmpresaKeys } from '@/entities/fraccionamiento-empresa/hooks/fraccionamientos-empresa.keys'
import { instalacionKeys } from '@/entities/instalacion/hooks/instalacion.keys'
import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'
import type { Papel, Sesion } from '@/entities/sesion/types'
import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'
import { elegirOpcion } from '@/testing/select'

import { PaginaOrdenes } from './pagina-ordenes'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

const FRACC_1 = '11111111-1111-4111-8111-111111111111'
const FRACC_2 = '22222222-2222-4222-8222-222222222222'
const CASETA_1 = '33333333-3333-4333-8333-333333333333'
const EQ_CTRL = '44444444-4444-4444-8444-444444444444'
const EQ_TAB_1 = '55555555-5555-4555-8555-555555555555'
const EQ_TAB_2 = '66666666-6666-4666-8666-666666666666'
const TAB_CASETA_1 = '77777777-7777-4777-8777-777777777777'
const TAB_CASETA_2 = '88888888-8888-4888-8888-888888888888'
const REPORTE_1 = '99999999-9999-4999-8999-999999999999'

function sesionCon(papeles: Papel[]): Sesion {
  return {
    id: 'yo',
    nombre: 'Luis Técnico',
    correo: 'luis@islasgower.mx',
    papeles,
    expiraEn: '2026-12-23T22:00:00Z',
  }
}

function mockFraccionamientos() {
  return http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
    HttpResponse.json({
      fraccionamientos: [
        {
          id: FRACC_1,
          nombre: 'Bosques del Valle',
          municipio: 'Puebla',
          estaActivo: true,
          creadoEn: '2026-10-01T15:00:00Z',
          administradoresVigentes: 1,
          cliente: null,
        },
        {
          id: FRACC_2,
          nombre: 'Lomas del Sol',
          municipio: 'Zapopan',
          estaActivo: true,
          creadoEn: '2026-10-02T15:00:00Z',
          administradoresVigentes: 1,
          cliente: null,
        },
      ],
      pagina: 1,
      porPagina: 50,
      total: 2,
    }),
  )
}

function parsearPagina(valor: unknown): number | undefined {
  if (typeof valor === 'number') return valor
  if (typeof valor === 'string' && /^\d+$/.test(valor)) return Number(valor)
  return undefined
}

function renderizar(papeles: Papel[], rutaInicial = '/ordenes') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles))

  const rootRoute = createRootRoute()
  const privadoRoute = createRoute({ getParentRoute: () => rootRoute, id: '_privado' })
  const rutaOrdenes = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/ordenes',
    validateSearch: (search: Record<string, unknown>) => ({
      pagina: parsearPagina(search.pagina),
      fraccionamientoId: typeof search.fraccionamientoId === 'string' ? search.fraccionamientoId : undefined,
      tipo: typeof search.tipo === 'string' ? search.tipo : undefined,
      estado: typeof search.estado === 'string' ? search.estado : undefined,
    }),
    component: PaginaOrdenes,
  })
  const history = createMemoryHistory({ initialEntries: [rutaInicial] })
  const router = createRouter({
    routeTree: rootRoute.addChildren([privadoRoute.addChildren([rutaOrdenes])]),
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

describe('PaginaOrdenes', () => {
  it('restringe la sección a técnico y dirección sin consultar datos para otros papeles', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/ordenes-servicio`, () => {
        llamadas += 1
        return HttpResponse.json({ ordenes: [], pagina: 1, porPagina: 20, total: 0 })
      }),
      http.get(`${baseUrl}/empresa/fraccionamientos`, () => {
        llamadas += 1
        return HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 50, total: 0 })
      }),
    )

    renderizar(['operacion'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Abrir orden/i })).not.toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('muestra error con reintento y estado vacío con y sin filtros', async () => {
    let intento = 0
    server.use(
      mockFraccionamientos(),
      http.get(`${baseUrl}/empresa/ordenes-servicio`, () => {
        intento += 1
        if (intento === 1) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({ ordenes: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )
    const user = userEvent.setup()

    renderizar(['tecnico'])

    await user.click(await screen.findByRole('button', { name: /Reintentar/i }))
    expect(await screen.findByText('Sin órdenes de servicio')).toBeInTheDocument()

    await elegirOpcion(user, screen.getByLabelText('Estado'), 'Abierta')
    expect(await screen.findByText('Sin órdenes con estos filtros')).toBeInTheDocument()
  })

  it('valida filtros de la URL, sincroniza cambios, corrige página fuera de rango y oculta IDs desconocidos', async () => {
    const urls: string[] = []
    server.use(
      mockFraccionamientos(),
      http.get(`${baseUrl}/empresa/ordenes-servicio`, ({ request }) => {
        urls.push(request.url)
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? '1')
        if (pagina === 2) {
          return HttpResponse.json({
            ordenes: [
              {
                id: 'ord-21',
                fraccionamientoId: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
                tipo: 'mantenimiento',
                casetaId: null,
                equipos: [],
                equiposNuevos: [],
                reporteEquipoId: null,
                tecnicoId: 'tec-secreto-999',
                estado: 'cerrada',
                abiertaEn: '2026-12-20T10:00:00Z',
                cerradaEn: '2026-12-21T10:00:00Z',
                canceladaEn: null,
                motivoCancelacion: null,
              },
            ],
            pagina: 2,
            porPagina: 20,
            total: 21,
          })
        }
        return HttpResponse.json({ ordenes: [], pagina, porPagina: 20, total: 21 })
      }),
    )

    const user = userEvent.setup()
    const { router, history } = renderizar(
      ['direccion'],
      '/ordenes?pagina=99&tipo=invalido&estado=desconocido&fraccionamientoId=no-uuid',
    )

    expect(await screen.findByText('Fraccionamiento sin nombre')).toBeInTheDocument()
    expect(screen.queryByText(/aaaaaaaa-aaaa/)).not.toBeInTheDocument()
    expect(urls[0]).toBe(`${baseUrl}/empresa/ordenes-servicio?pagina=99&porPagina=20`)
    expect(router.state.location.search).toEqual({ pagina: 2 })
    expect(history.length).toBe(1)

    await elegirOpcion(user, screen.getByLabelText('Tipo'), 'Mantenimiento')
    await waitFor(() => expect(router.state.location.search).toEqual({ tipo: 'mantenimiento' }))
    await user.click(screen.getByRole('button', { name: /Quitar filtros/i }))
    await waitFor(() => expect(router.state.location.search).toEqual({}))
  })

  it('muestra la ficha de orden con sus datos sin tecnicoId y oculta acciones si no está abierta', async () => {
    server.use(
      mockFraccionamientos(),
      http.get(`${baseUrl}/empresa/ordenes-servicio`, () =>
        HttpResponse.json({
          ordenes: [
            {
              id: 'ord-rep',
              fraccionamientoId: FRACC_1,
              tipo: 'reemplazo',
              casetaId: CASETA_1,
              equipos: [EQ_CTRL, EQ_TAB_1],
              equiposNuevos: [EQ_TAB_1],
              reporteEquipoId: REPORTE_1,
              tecnicoId: 'tec-id-oculto',
              estado: 'abierta',
              abiertaEn: '2026-12-20T10:00:00Z',
              cerradaEn: null,
              canceladaEn: null,
              motivoCancelacion: null,
            },
            {
              id: 'ord-canc',
              fraccionamientoId: FRACC_2,
              tipo: 'instalacion',
              casetaId: null,
              equipos: [],
              equiposNuevos: [],
              reporteEquipoId: null,
              tecnicoId: 'tec-id-oculto-2',
              estado: 'cancelada',
              abiertaEn: '2026-12-18T10:00:00Z',
              cerradaEn: null,
              canceladaEn: '2026-12-19T12:00:00Z',
              motivoCancelacion: 'a_pedido_del_cliente',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 2,
        }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_1}/casetas`, () =>
        HttpResponse.json({
          casetas: [
            {
              id: CASETA_1,
              nombre: 'Caseta Principal',
              tipoRed: 'ethernet',
              carriles: [],
              controladores: [],
              tablets: [],
            },
          ],
        }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_1}/equipos`, () =>
        HttpResponse.json({
          equipos: [
            {
              id: EQ_CTRL,
              tipo: 'controlador',
              modelo: 'ZK-C3',
              numeroSerie: 'CTRL-01',
              modalidad: 'renta',
              estado: 'instalado',
              fechaDeEntrega: '2026-12-01',
              estaPorRecuperar: false,
            },
            {
              id: EQ_TAB_1,
              tipo: 'tablet',
              modelo: 'Galaxy Tab A9',
              numeroSerie: 'TAB-02',
              modalidad: 'renta',
              estado: 'asignado',
              fechaDeEntrega: '2026-12-15',
              estaPorRecuperar: false,
            },
          ],
          pagina: 1,
          porPagina: 50,
          total: 2,
        }),
      ),
    )

    const user = userEvent.setup()
    renderizar(['tecnico'])

    await user.click(await screen.findByRole('button', { name: 'Ver detalle de orden de Reemplazo' }))
    const hoja = await screen.findByRole('dialog')
    expect(await within(hoja).findByText('Caseta Principal')).toBeInTheDocument()
    expect(await within(hoja).findByText('CTRL-01')).toBeInTheDocument()
    expect(within(hoja).getByText('TAB-02')).toBeInTheDocument()
    expect(within(hoja).getByText('Nuevo')).toBeInTheDocument()
    expect(within(hoja).getByText('Atiende un reporte de falla')).toBeInTheDocument()
    expect(within(hoja).queryByText(/tec-id-oculto/)).not.toBeInTheDocument()
    expect(within(hoja).getByRole('button', { name: 'Cerrar orden' })).toBeInTheDocument()
    expect(within(hoja).getByRole('button', { name: 'Cancelar orden' })).toBeInTheDocument()

    await user.click(within(hoja).getByRole('button', { name: 'Cerrar' }))
    await user.click(screen.getByRole('button', { name: 'Ver detalle de orden de Instalación' }))
    const hojaCancelada = await screen.findByRole('dialog')
    expect(within(hojaCancelada).getByText('Sin caseta en particular')).toBeInTheDocument()
    expect(within(hojaCancelada).getByText('A pedido del cliente')).toBeInTheDocument()
    expect(within(hojaCancelada).queryByRole('button', { name: 'Cerrar orden' })).not.toBeInTheDocument()
    expect(within(hojaCancelada).queryByRole('button', { name: 'Cancelar orden' })).not.toBeInTheDocument()
  })

  it('abre orden limpiando caseta/equipos/reporte al cambiar fraccionamiento y muestra errores por campo', async () => {
    const avisoSpy = vi.spyOn(toast, 'success')
    let intentos = 0
    let cuerpoEnviado: unknown
    server.use(
      mockFraccionamientos(),
      http.get(`${baseUrl}/empresa/ordenes-servicio`, () =>
        HttpResponse.json({ ordenes: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_1}/casetas`, () =>
        HttpResponse.json({
          casetas: [
            {
              id: CASETA_1,
              nombre: 'Caseta Norte',
              tipoRed: 'ethernet',
              carriles: [],
              controladores: [],
              tablets: [],
            },
          ],
        }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_2}/casetas`, () =>
        HttpResponse.json({ casetas: [] }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_1}/equipos`, () =>
        HttpResponse.json({
          equipos: [
            {
              id: EQ_CTRL,
              tipo: 'controlador',
              modelo: 'ZK-C3',
              numeroSerie: 'CTRL-01',
              modalidad: 'renta',
              estado: 'asignado',
              fechaDeEntrega: '2026-12-01',
              estaPorRecuperar: false,
            },
          ],
          pagina: 1,
          porPagina: 50,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_2}/equipos`, () =>
        HttpResponse.json({ equipos: [], pagina: 1, porPagina: 50, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/reportes-equipo`, () =>
        HttpResponse.json({
          reportes: [
            {
              id: REPORTE_1,
              fraccionamientoId: FRACC_1,
              nombreFraccionamiento: 'Bosques del Valle',
              equipoId: EQ_CTRL,
              casetaId: CASETA_1,
              nombreCaseta: 'Caseta Norte',
              motivo: 'no_abre_la_pluma',
              texto: 'Falla intermitente',
              creadoEn: '2026-12-20T12:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 50,
          total: 1,
        }),
      ),
      http.post(`${baseUrl}/empresa/ordenes-servicio`, async ({ request }) => {
        intentos += 1
        cuerpoEnviado = await request.json()
        if (intentos === 1) {
          return problemHttpResponse(409, 'conflicto', {
            errores: [
              { campo: 'equipos', mensaje: 'El equipo no permite ese trabajo.' },
              { campo: 'equiposNuevos', mensaje: 'Elija al menos un equipo nuevo.' },
              { campo: 'reporteEquipoId', mensaje: 'El reporte ya fue atendido.' },
            ],
          })
        }
        return HttpResponse.json(
          {
            id: 'ord-nueva',
            fraccionamientoId: FRACC_1,
            tipo: 'reemplazo',
            casetaId: CASETA_1,
            equipos: [EQ_CTRL],
            equiposNuevos: [EQ_CTRL],
            reporteEquipoId: null,
            tecnicoId: 'yo',
            estado: 'abierta',
            abiertaEn: '2026-12-23T12:00:00Z',
            cerradaEn: null,
            canceladaEn: null,
            motivoCancelacion: null,
          },
          { status: 201 },
        )
      }),
    )

    const user = userEvent.setup()
    const { queryClient } = renderizar(['tecnico'])
    const invalidaSpy = vi.spyOn(queryClient, 'invalidateQueries')

    await user.click(await screen.findByRole('button', { name: /Abrir orden/i }))
    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).queryByLabelText(/Código de su autenticador/i)).not.toBeInTheDocument()

    await elegirOpcion(user, within(dialogo).getByLabelText(/Fraccionamiento/i), 'Bosques del Valle')
    await waitFor(() => expect(within(dialogo).getByLabelText(/Caseta/i)).not.toBeDisabled())
    await elegirOpcion(user, within(dialogo).getByLabelText(/Caseta/i), 'Caseta Norte')
    await user.click(await within(dialogo).findByLabelText(/Controlador · ZK-C3 \(CTRL-01\)/i))
    await waitFor(() => expect(within(dialogo).getByLabelText(/Reporte de falla/i)).not.toBeDisabled())
    await elegirOpcion(user, within(dialogo).getByLabelText(/Reporte de falla/i), /Falla intermitente/i)

    // Al cambiar de fraccionamiento se limpian caseta, equipos y reporte.
    await elegirOpcion(user, within(dialogo).getByLabelText(/Fraccionamiento/i), 'Lomas del Sol')
    expect(within(dialogo).getByLabelText(/Caseta/i)).toHaveTextContent('Sin caseta en particular')
    expect(within(dialogo).getByLabelText(/Reporte de falla/i)).toHaveTextContent('No atiende ningún reporte')

    await elegirOpcion(user, within(dialogo).getByLabelText(/Fraccionamiento/i), 'Bosques del Valle')
    await elegirOpcion(user, within(dialogo).getByLabelText(/Tipo de orden/i), 'Reemplazo')
    await waitFor(() => expect(within(dialogo).getByLabelText(/Caseta/i)).not.toBeDisabled())
    await elegirOpcion(user, within(dialogo).getByLabelText(/Caseta/i), 'Caseta Norte')
    await user.click(await within(dialogo).findByLabelText(/Controlador · ZK-C3 \(CTRL-01\)/i))
    await user.click(within(dialogo).getByRole('button', { name: 'Abrir orden' }))

    expect(await within(dialogo).findByText('El equipo no permite ese trabajo.')).toBeInTheDocument()
    expect(within(dialogo).getByText('Elija al menos un equipo nuevo.')).toBeInTheDocument()
    expect(within(dialogo).getByText('El reporte ya fue atendido.')).toBeInTheDocument()

    const grupoNuevos = within(dialogo).getAllByLabelText(/Controlador · ZK-C3 \(CTRL-01\)/i)[1]!
    await user.click(grupoNuevos)
    await user.click(within(dialogo).getByRole('button', { name: 'Abrir orden' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(cuerpoEnviado).toEqual({
      fraccionamientoId: FRACC_1,
      tipo: 'reemplazo',
      casetaId: CASETA_1,
      equipos: [EQ_CTRL],
      equiposNuevos: [EQ_CTRL],
    })
    expect(avisoSpy).toHaveBeenCalledWith('Orden de servicio abierta')
    expect(invalidaSpy).toHaveBeenCalledWith({ queryKey: fraccionamientosEmpresaKeys.all })
    expect(invalidaSpy).toHaveBeenCalledWith({ queryKey: instalacionKeys.ordenesRetiro(FRACC_1) })
    expect(invalidaSpy).toHaveBeenCalledWith({ queryKey: equipoKeys.reportes() })
    avisoSpy.mockRestore()
  })

  it('cierra orden enlazando tablets sin repetir, maneja 401 codigo-invalido y mantiene 409 en el diálogo', async () => {
    let estadoOrden: 'abierta' | 'cerrada' = 'abierta'
    let intentos = 0
    let cuerpoCierre: unknown
    server.use(
      mockFraccionamientos(),
      http.get(`${baseUrl}/empresa/ordenes-servicio`, () =>
        HttpResponse.json({
          ordenes: [
            {
              id: 'ord-inst',
              fraccionamientoId: FRACC_1,
              tipo: 'instalacion',
              casetaId: CASETA_1,
              equipos: [EQ_TAB_1, EQ_TAB_2],
              equiposNuevos: [],
              reporteEquipoId: null,
              tecnicoId: 'yo',
              estado: estadoOrden,
              abiertaEn: '2026-12-20T10:00:00Z',
              cerradaEn: estadoOrden === 'cerrada' ? '2026-12-23T12:00:00Z' : null,
              canceladaEn: null,
              motivoCancelacion: null,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_1}/equipos`, () =>
        HttpResponse.json({
          equipos: [
            {
              id: EQ_TAB_1,
              tipo: 'tablet',
              modelo: 'Tab A9',
              numeroSerie: 'TAB-01',
              modalidad: 'renta',
              estado: 'asignado',
              fechaDeEntrega: '2026-12-10',
              estaPorRecuperar: false,
            },
            {
              id: EQ_TAB_2,
              tipo: 'tablet',
              modelo: 'Tab A9',
              numeroSerie: 'TAB-02',
              modalidad: 'renta',
              estado: 'asignado',
              fechaDeEntrega: '2026-12-10',
              estaPorRecuperar: false,
            },
          ],
          pagina: 1,
          porPagina: 50,
          total: 2,
        }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_1}/casetas`, () =>
        HttpResponse.json({
          casetas: [
            {
              id: CASETA_1,
              nombre: 'Caseta Norte',
              tipoRed: 'ethernet',
              carriles: [],
              controladores: [],
              tablets: [
                {
                  id: TAB_CASETA_1,
                  nombre: 'Tablet 1',
                  estaActivada: true,
                  estaRegistrada: false,
                  creadoEn: '2026-12-11T10:00:00Z',
                },
                {
                  id: TAB_CASETA_2,
                  nombre: 'Tablet 2',
                  estaActivada: false,
                  estaRegistrada: false,
                  creadoEn: '2026-12-11T10:00:00Z',
                },
              ],
            },
          ],
        }),
      ),
      http.post(`${baseUrl}/empresa/ordenes-servicio/ord-inst/cierre`, async ({ request }) => {
        intentos += 1
        cuerpoCierre = await request.json()
        if (intentos === 1) {
          return problemHttpResponse(401, 'codigo-invalido', { detail: 'Código incorrecto.' })
        }
        if (intentos === 2) {
          return problemHttpResponse(409, 'conflicto', {
            detail: 'Falta conectar en la caseta parte de su equipo.',
          })
        }
        estadoOrden = 'cerrada'
        return HttpResponse.json({
          id: 'ord-inst',
          fraccionamientoId: FRACC_1,
          tipo: 'instalacion',
          casetaId: CASETA_1,
          equipos: [EQ_TAB_1, EQ_TAB_2],
          equiposNuevos: [],
          reporteEquipoId: null,
          tecnicoId: 'yo',
          estado: 'cerrada',
          abiertaEn: '2026-12-20T10:00:00Z',
          cerradaEn: '2026-12-23T12:00:00Z',
          canceladaEn: null,
          motivoCancelacion: null,
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['tecnico'])

    await user.click(await screen.findByRole('button', { name: 'Ver detalle de orden de Instalación' }))
    await user.click(await screen.findByRole('button', { name: 'Cerrar orden' }))

    const dialogs = screen.getAllByRole('dialog')
    const dialogoCerrar = dialogs[dialogs.length - 1]!
    expect(within(dialogoCerrar).getByText(/queda instalado; cada controlador/i)).toBeInTheDocument()

    const select1 = await within(dialogoCerrar).findByLabelText(/Tab A9 · Serie TAB-01/i)
    const select2 = within(dialogoCerrar).getByLabelText(/Tab A9 · Serie TAB-02/i)
    await waitFor(() => expect(select1).not.toBeDisabled())

    await elegirOpcion(user, select1, /Tablet 1/i)
    await user.click(select2)
    expect(await screen.findByRole('option', { name: /Tablet 1/i })).toHaveAttribute('aria-disabled', 'true')
    await user.keyboard('{Escape}')

    const campoCodigo = within(dialogoCerrar).getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '000000')
    await user.click(within(dialogoCerrar).getByRole('button', { name: 'Cerrar orden' }))

    expect(await within(dialogoCerrar).findByText('Código incorrecto.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoCodigo).toHaveFocus())

    await user.type(campoCodigo, '111111')
    await user.click(within(dialogoCerrar).getByRole('button', { name: 'Cerrar orden' }))

    expect(
      await within(dialogoCerrar).findByText('Falta conectar en la caseta parte de su equipo.'),
    ).toBeInTheDocument()
    expect(cuerpoCierre).toEqual({
      codigo: '111111',
      tablets: [{ equipoId: EQ_TAB_1, tabletId: TAB_CASETA_1 }],
    })

    await elegirOpcion(user, select2, /Tablet 2/i)
    await user.type(campoCodigo, '654321')
    await user.click(within(dialogoCerrar).getByRole('button', { name: 'Cerrar orden' }))

    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1))
    expect(cuerpoCierre).toEqual({
      codigo: '654321',
      tablets: [
        { equipoId: EQ_TAB_1, tabletId: TAB_CASETA_1 },
        { equipoId: EQ_TAB_2, tabletId: TAB_CASETA_2 },
      ],
    })
    expect(screen.queryByRole('button', { name: 'Cerrar orden' })).not.toBeInTheDocument()
  })

  it('cancela una orden con motivo «otro», valida longitud, maneja errores en motivo.texto y cierra', async () => {
    let cuerpoCancelacion: unknown
    let intentos = 0
    server.use(
      mockFraccionamientos(),
      http.get(`${baseUrl}/empresa/ordenes-servicio`, () =>
        HttpResponse.json({
          ordenes: [
            {
              id: 'ord-open',
              fraccionamientoId: FRACC_1,
              tipo: 'mantenimiento',
              casetaId: null,
              equipos: [],
              equiposNuevos: [],
              reporteEquipoId: null,
              tecnicoId: 'yo',
              estado: 'abierta',
              abiertaEn: '2026-12-20T10:00:00Z',
              cerradaEn: null,
              canceladaEn: null,
              motivoCancelacion: null,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.post(`${baseUrl}/empresa/ordenes-servicio/ord-open/cancelacion`, async ({ request }) => {
        intentos += 1
        cuerpoCancelacion = await request.json()
        if (intentos === 1) {
          return problemHttpResponse(422, 'validacion', {
            errores: [{ campo: 'motivo.texto', mensaje: 'Explique con más detalle.' }],
          })
        }
        return HttpResponse.json({
          id: 'ord-open',
          fraccionamientoId: FRACC_1,
          tipo: 'mantenimiento',
          casetaId: null,
          equipos: [],
          equiposNuevos: [],
          reporteEquipoId: null,
          tecnicoId: 'yo',
          estado: 'cancelada',
          abiertaEn: '2026-12-20T10:00:00Z',
          cerradaEn: null,
          canceladaEn: '2026-12-23T13:00:00Z',
          motivoCancelacion: 'otro',
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: 'Ver detalle de orden de Mantenimiento' }))
    await user.click(await screen.findByRole('button', { name: 'Cancelar orden' }))

    const dialogs = screen.getAllByRole('dialog')
    const dialogoCancelar = dialogs[dialogs.length - 1]!
    expect(within(dialogoCancelar).getByText(/No incluya datos personales/i)).toBeInTheDocument()

    await elegirOpcion(user, within(dialogoCancelar).getByLabelText(/Motivo/i), 'Otro motivo')
    const campoTexto = within(dialogoCancelar).getByLabelText(/Explicación/i)
    const campoCodigo = within(dialogoCancelar).getByLabelText(/Código de su autenticador/i)
    await user.type(campoTexto, 'Corto')
    await user.type(campoCodigo, '123456')
    await user.click(within(dialogoCancelar).getByRole('button', { name: 'Cancelar orden' }))

    expect(await within(dialogoCancelar).findByText('Ingrese al menos 10 caracteres.')).toBeInTheDocument()

    await user.clear(campoTexto)
    await user.type(campoTexto, 'El acceso estuvo cerrado por obra.')
    await user.click(within(dialogoCancelar).getByRole('button', { name: 'Cancelar orden' }))

    expect(await within(dialogoCancelar).findByText('Explique con más detalle.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoTexto).toHaveFocus())

    await user.type(campoCodigo, '654321')
    await user.click(within(dialogoCancelar).getByRole('button', { name: 'Cancelar orden' }))

    await waitFor(() => expect(screen.getAllByRole('dialog')).toHaveLength(1))
    expect(cuerpoCancelacion).toEqual({
      codigo: '654321',
      motivo: { clave: 'otro', texto: 'El acceso estuvo cerrado por obra.' },
    })
  })

  it('recorre todas las páginas de reportes abiertos y filtra por fraccionamiento al abrir orden', async () => {
    const paginasPedidas: string[] = []
    server.use(
      mockFraccionamientos(),
      http.get(`${baseUrl}/empresa/ordenes-servicio`, () =>
        HttpResponse.json({ ordenes: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_1}/casetas`, () =>
        HttpResponse.json({ casetas: [] }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_1}/equipos`, () =>
        HttpResponse.json({ equipos: [], pagina: 1, porPagina: 50, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/reportes-equipo`, ({ request }) => {
        const url = new URL(request.url)
        const pagina = url.searchParams.get('pagina') ?? '1'
        paginasPedidas.push(`${pagina}:${url.searchParams.get('porPagina')}`)
        if (pagina === '1') {
          return HttpResponse.json({
            reportes: [
              {
                id: 'rep-otro',
                fraccionamientoId: FRACC_2,
                nombreFraccionamiento: 'Lomas del Sol',
                equipoId: null,
                casetaId: null,
                nombreCaseta: null,
                motivo: 'danio_visible',
                texto: 'Reporte de otro fraccionamiento',
                creadoEn: '2026-12-21T12:00:00Z',
              },
            ],
            pagina: 1,
            porPagina: 50,
            total: 2,
          })
        }
        return HttpResponse.json({
          reportes: [
            {
              id: REPORTE_1,
              fraccionamientoId: FRACC_1,
              nombreFraccionamiento: 'Bosques del Valle',
              equipoId: null,
              casetaId: CASETA_1,
              nombreCaseta: 'Caseta Sur',
              motivo: 'no_lee_tags',
              texto: 'Reporte en segunda página',
              creadoEn: '2026-12-19T12:00:00Z',
            },
          ],
          pagina: 2,
          porPagina: 50,
          total: 2,
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['tecnico'])

    await user.click(await screen.findByRole('button', { name: /Abrir orden/i }))
    const dialogo = await screen.findByRole('dialog')
    await waitFor(() => expect(within(dialogo).getByLabelText(/Fraccionamiento/i)).not.toBeDisabled())
    await elegirOpcion(user, within(dialogo).getByLabelText(/Fraccionamiento/i), 'Bosques del Valle')

    const selectorReporte = within(dialogo).getByLabelText(/Reporte de falla/i)
    await waitFor(() => expect(selectorReporte).not.toBeDisabled())
    expect(paginasPedidas).toEqual(['1:50', '2:50'])
    await user.click(selectorReporte)
    expect(
      await screen.findByRole('option', {
        name: /Caseta Sur · No lee tags — Reporte en segunda página/i,
      }),
    ).toBeInTheDocument()
    expect(screen.queryByRole('option', { name: /Reporte de otro fraccionamiento/i })).not.toBeInTheDocument()
  })

  it('muestra error con reintento en filtros y al fallar fraccionamientos, casetas o reportes en el diálogo', async () => {
    let falloFraccionamientos = true
    let falloCasetas = true
    let falloReportes = true
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () => {
        if (falloFraccionamientos) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({
          fraccionamientos: [
            {
              id: FRACC_1,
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
      http.get(`${baseUrl}/empresa/ordenes-servicio`, () =>
        HttpResponse.json({ ordenes: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_1}/casetas`, () => {
        if (falloCasetas) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({
          casetas: [
            {
              id: CASETA_1,
              nombre: 'Caseta Norte',
              tipoRed: 'ethernet',
              carriles: [],
              controladores: [],
              tablets: [],
            },
          ],
        })
      }),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_1}/equipos`, () =>
        HttpResponse.json({ equipos: [], pagina: 1, porPagina: 50, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/reportes-equipo`, () => {
        if (falloReportes) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({
          reportes: [
            {
              id: REPORTE_1,
              fraccionamientoId: FRACC_1,
              nombreFraccionamiento: 'Bosques del Valle',
              equipoId: null,
              casetaId: null,
              nombreCaseta: null,
              motivo: 'otro',
              texto: 'Falla recuperada',
              creadoEn: '2026-12-20T12:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 50,
          total: 1,
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['tecnico'])

    // Error en filtro de fraccionamientos de la página principal.
    const filtroFracc = await screen.findByLabelText('Fraccionamiento')
    expect(filtroFracc).toBeDisabled()
    expect(await screen.findByRole('button', { name: /Reintentar/i })).toBeInTheDocument()

    // Dentro del diálogo también muestra el error con reintento y deshabilita fraccionamientos.
    await user.click(screen.getByRole('button', { name: /Abrir orden/i }))
    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).getByLabelText(/Fraccionamiento/i)).toBeDisabled()
    falloFraccionamientos = false
    await user.click(await within(dialogo).findByRole('button', { name: /Reintentar/i }))

    await waitFor(() => expect(within(dialogo).getByLabelText(/Fraccionamiento/i)).not.toBeDisabled())
    await elegirOpcion(user, within(dialogo).getByLabelText(/Fraccionamiento/i), 'Bosques del Valle')

    // Casetas y reportes fallan: ambos muestran error con reintento y quedan deshabilitados.
    await waitFor(() =>
      expect(within(dialogo).getAllByRole('button', { name: /Reintentar/i })).toHaveLength(2),
    )
    expect(within(dialogo).getByLabelText(/Caseta/i)).toBeDisabled()
    expect(within(dialogo).getByLabelText(/Reporte de falla/i)).toBeDisabled()

    falloCasetas = false
    falloReportes = false
    const botonesReintentar = within(dialogo).getAllByRole('button', { name: /Reintentar/i })
    await user.click(botonesReintentar[0]!)
    await user.click(botonesReintentar[1]!)

    await waitFor(() => expect(within(dialogo).getByLabelText(/Caseta/i)).not.toBeDisabled())
    await waitFor(() => expect(within(dialogo).getByLabelText(/Reporte de falla/i)).not.toBeDisabled())
    await user.click(within(dialogo).getByLabelText(/Caseta/i))
    expect(await screen.findByRole('option', { name: 'Caseta Norte' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await user.click(within(dialogo).getByLabelText(/Reporte de falla/i))
    expect(await screen.findByRole('option', { name: /Falla recuperada/i })).toBeInTheDocument()
  })
})
