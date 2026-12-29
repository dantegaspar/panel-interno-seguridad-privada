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

import { PaginaInventario } from './pagina-inventario'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

const EQUIPO_ID = '11111111-1111-4111-8111-111111111111'
const FRACC_ID = '22222222-2222-4222-8222-222222222222'
const LOTE_ID = '33333333-3333-4333-8333-333333333333'

function sesionCon(papeles: Papel[]): Sesion {
  return {
    id: 'yo',
    nombre: 'Usuario Prueba',
    correo: 'prueba@islasgower.mx',
    papeles,
    expiraEn: '2026-12-22T22:00:00Z',
  }
}

function mockFraccionamientos() {
  server.use(
    http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
      HttpResponse.json({
        fraccionamientos: [
          {
            id: FRACC_ID,
            nombre: 'Bosques del Sur',
            municipio: 'Zapopan',
            estaActivo: true,
            creadoEn: '2026-01-01T12:00:00Z',
            administradoresVigentes: 1,
            cliente: null,
          },
        ],
        pagina: 1,
        porPagina: 50,
        total: 1,
      }),
    ),
  )
}

function parsearSeccion(valor: unknown) {
  if (valor === 'equipos' || valor === 'lotes' || valor === 'atencion' || valor === 'reportes') return valor
  return undefined
}

function parsearPagina(valor: unknown) {
  if (typeof valor === 'number') return valor
  if (typeof valor === 'string' && /^\d+$/.test(valor)) return Number(valor)
  return undefined
}

function validarBusquedaInventario(search: Record<string, unknown>) {
  return {
    seccion: parsearSeccion(search.seccion),
    pagina: parsearPagina(search.pagina),
    tipo: typeof search.tipo === 'string' ? search.tipo : undefined,
    estado: typeof search.estado === 'string' ? search.estado : undefined,
    numeroSerie: typeof search.numeroSerie === 'string' ? search.numeroSerie : undefined,
    fraccionamientoId: typeof search.fraccionamientoId === 'string' ? search.fraccionamientoId : undefined,
    incluirVendidos: search.incluirVendidos === true || search.incluirVendidos === 'true' ? true : undefined,
  }
}

function renderizar(papeles: Papel[], rutaInicial = '/inventario') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles))

  const rootRoute = createRootRoute()
  const privadoRoute = createRoute({ getParentRoute: () => rootRoute, id: '_privado' })
  const rutaInventario = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/inventario',
    validateSearch: validarBusquedaInventario,
    component: PaginaInventario,
  })
  const rutaFraccionamiento = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/fraccionamientos/$fraccionamientoId',
    component: () => <div>Ficha fraccionamiento</div>,
  })

  const history = createMemoryHistory({ initialEntries: [rutaInicial] })
  const router = createRouter({
    routeTree: rootRoute.addChildren([privadoRoute.addChildren([rutaInventario, rutaFraccionamiento])]),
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

describe('PaginaInventario', () => {
  it('oculta las pestañas sin permiso y muestra EstadoSinPermiso si la URL pide una prohibida', async () => {
    let llamadasLotes = 0
    mockFraccionamientos()
    server.use(
      http.get(`${baseUrl}/empresa/lotes-tags`, () => {
        llamadasLotes += 1
        return HttpResponse.json({ lotes: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )

    renderizar(['soporte'], '/inventario?seccion=lotes')

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Equipos' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Por atender' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Reportes de falla' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Lotes de tags' })).not.toBeInTheDocument()
    expect(llamadasLotes).toBe(0)
  })

  it('impide ver la sección a cobranza sin lanzar consultas', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/equipos`, () => {
        llamadas += 1
        return HttpResponse.json({ equipos: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )

    renderizar(['cobranza'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('muestra solo equipos para operación y oculta el botón de alta', async () => {
    mockFraccionamientos()
    server.use(
      http.get(`${baseUrl}/empresa/equipos`, () =>
        HttpResponse.json({ equipos: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
    )

    renderizar(['operacion'])

    expect(await screen.findByText('Sin equipos registrados')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Equipos' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Lotes de tags' })).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Por atender' })).not.toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Reportes de falla' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Registrar equipo/i })).not.toBeInTheDocument()
  })

  it('ignora tipo y estado inválidos en la URL y muestra error con reintento', async () => {
    let urlRecibida = ''
    let intentos = 0
    mockFraccionamientos()
    server.use(
      http.get(`${baseUrl}/empresa/equipos`, ({ request }) => {
        intentos += 1
        urlRecibida = request.url
        if (intentos === 1) {
          return problemHttpResponse(500, 'error-interno')
        }
        return HttpResponse.json({
          equipos: [
            {
              id: EQUIPO_ID,
              tipo: 'tablet',
              modelo: 'Tab-X',
              numeroSerie: 'TB-100',
              costoEnCentavos: 550000,
              estado: 'asignado',
              asignacion: {
                fraccionamientoId: FRACC_ID,
                modalidad: 'renta',
                fecha: '2026-12-10',
                referenciaActa: 'ACTA-1',
              },
              finGarantia: '2027-12-10',
              creadoEn: '2026-12-01T12:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['tecnico'], '/inventario?tipo=invalido&estado=raro')

    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeInTheDocument()
    const params = new URL(urlRecibida).searchParams
    expect(params.get('tipo')).toBeNull()
    expect(params.get('estado')).toBeNull()

    await user.click(screen.getByRole('button', { name: 'Reintentar' }))
    expect((await screen.findAllByText('TB-100'))[0]).toBeInTheDocument()
    expect(within(screen.getByRole('table')).getByText('Bosques del Sur')).toBeInTheDocument()
  })

  it('valida alta de equipo con código inválido y error de campo en numeroSerie', async () => {
    let intentos = 0
    mockFraccionamientos()
    server.use(
      http.get(`${baseUrl}/empresa/equipos`, () =>
        HttpResponse.json({ equipos: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.post(`${baseUrl}/empresa/equipos`, () => {
        intentos += 1
        if (intentos === 1) {
          return problemHttpResponse(401, 'codigo-invalido', { detail: 'Código incorrecto.' })
        }
        if (intentos === 2) {
          return problemHttpResponse(409, 'conflicto', {
            errores: [{ campo: 'numeroSerie', mensaje: 'La serie ya existe.' }],
          })
        }
        return HttpResponse.json(
          {
            id: EQUIPO_ID,
            tipo: 'controlador',
            modelo: 'IG-C100',
            numeroSerie: 'SER-9',
            costoEnCentavos: 120000,
            estado: 'en_almacen',
            asignacion: null,
            finGarantia: null,
            creadoEn: '2026-12-01T12:00:00Z',
          },
          { status: 201 },
        )
      }),
    )

    const user = userEvent.setup()
    renderizar(['tecnico'])

    await user.click(await screen.findByRole('button', { name: /Registrar equipo/i }))
    await user.type(screen.getByLabelText(/Modelo/i), 'IG-C100')
    const campoSerie = screen.getByLabelText(/Número de serie/i, { selector: 'input#alta-equipo-serie' })
    await user.type(campoSerie, 'SER-9')
    await user.type(screen.getByLabelText(/Costo en pesos/i), '1200')
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '000000')
    await user.click(screen.getByRole('button', { name: 'Registrar equipo' }))

    expect(await screen.findByText('Código incorrecto.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoCodigo).toHaveFocus())

    await user.type(campoCodigo, '111111')
    await user.click(screen.getByRole('button', { name: 'Registrar equipo' }))

    expect(await screen.findByText('La serie ya existe.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoSerie).toHaveFocus())

    await user.type(campoCodigo, '222222')
    await user.click(screen.getByRole('button', { name: 'Registrar equipo' }))

    const dialogoExito = await screen.findByRole('dialog')
    expect(within(dialogoExito).getByRole('heading', { name: 'Equipo registrado' })).toBeInTheDocument()
    expect(within(dialogoExito).getByText(/SER-9/)).toBeInTheDocument()
    expect(within(dialogoExito).getByRole('button', { name: 'Asignar ahora' })).toBeInTheDocument()
    await user.click(within(dialogoExito).getByRole('button', { name: 'Más tarde' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('muestra solo movimientos permitidos, avisa en venta y bloquea PATCH sin cambios', async () => {
    let llamadasPatch = 0
    let cuerpoAsignacion: unknown
    mockFraccionamientos()
    server.use(
      http.get(`${baseUrl}/empresa/equipos`, () =>
        HttpResponse.json({
          equipos: [
            {
              id: EQUIPO_ID,
              tipo: 'controlador',
              modelo: 'IG-C100',
              numeroSerie: 'SER-01',
              costoEnCentavos: 250000,
              estado: 'en_almacen',
              asignacion: null,
              finGarantia: '2027-03-15',
              creadoEn: '2026-12-01T12:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/equipos/${EQUIPO_ID}`, () =>
        HttpResponse.json({
          id: EQUIPO_ID,
          tipo: 'controlador',
          modelo: 'IG-C100',
          numeroSerie: 'SER-01',
          costoEnCentavos: 250000,
          estado: 'en_almacen',
          asignacion: null,
          finGarantia: '2027-03-15',
          creadoEn: '2026-12-01T12:00:00Z',
        }),
      ),
      http.get(`${baseUrl}/empresa/equipos/${EQUIPO_ID}/movimientos`, () =>
        HttpResponse.json({ movimientos: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.patch(`${baseUrl}/empresa/equipos/${EQUIPO_ID}`, () => {
        llamadasPatch += 1
        return HttpResponse.json({})
      }),
      http.post(`${baseUrl}/empresa/equipos/${EQUIPO_ID}/asignacion`, async ({ request }) => {
        cuerpoAsignacion = await request.json()
        return HttpResponse.json({
          id: EQUIPO_ID,
          tipo: 'controlador',
          modelo: 'IG-C100',
          numeroSerie: 'SER-01',
          costoEnCentavos: 250000,
          estado: 'vendido',
          asignacion: {
            fraccionamientoId: FRACC_ID,
            modalidad: 'venta',
            fecha: '2026-12-20',
            referenciaActa: 'ACTA-V1',
          },
          finGarantia: '2027-03-15',
          creadoEn: '2026-12-01T12:00:00Z',
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: /Controlador de pluma/i }))

    const hoja = await screen.findByRole('dialog')
    expect(await within(hoja).findByText('$2,500.00')).toBeInTheDocument()
    expect(within(hoja).getByText('15 mar 2027')).toBeInTheDocument()
    expect(within(hoja).getByRole('button', { name: 'Asignar' })).toBeInTheDocument()
    expect(within(hoja).getByRole('button', { name: 'Reportar pérdida' })).toBeInTheDocument()
    expect(within(hoja).getByRole('button', { name: 'Dar de baja' })).toBeInTheDocument()
    expect(within(hoja).queryByRole('button', { name: 'Enviar a reparación' })).not.toBeInTheDocument()
    expect(within(hoja).queryByRole('button', { name: 'Registrar devolución' })).not.toBeInTheDocument()

    // PATCH sin cambios
    await user.click(screen.getByRole('button', { name: 'Editar datos' }))
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Guardar cambios' }))
    expect(await screen.findByText('No hay cambios por guardar.')).toBeInTheDocument()
    expect(llamadasPatch).toBe(0)
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    // Asignación con modalidad venta
    await user.click(screen.getByRole('button', { name: 'Asignar' }))
    await elegirOpcion(
      user,
      screen.getByLabelText(/Fraccionamiento/i, { selector: '#asignar-equipo-fraccionamiento' }),
      'Bosques del Sur',
    )
    await elegirOpcion(user, screen.getByLabelText(/Modalidad/i), 'Venta')
    expect(
      await screen.findByText(/La modalidad de venta saca el equipo del inventario activo/i),
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText(/Referencia del acta/i), 'ACTA-V1')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '654321')
    await user.click(screen.getByRole('button', { name: 'Asignar equipo' }))

    await waitFor(() =>
      expect(cuerpoAsignacion).toMatchObject({
        codigo: '654321',
        fraccionamientoId: FRACC_ID,
        modalidad: 'venta',
        referenciaActa: 'ACTA-V1',
      }),
    )

    // Ya vendido: ninguno de los 5 movimientos aparece
    expect(await within(hoja).findByText('Vendido')).toBeInTheDocument()
    expect(within(hoja).queryByRole('button', { name: 'Asignar' })).not.toBeInTheDocument()
    expect(within(hoja).queryByRole('button', { name: 'Reportar pérdida' })).not.toBeInTheDocument()
    expect(within(hoja).queryByRole('button', { name: 'Dar de baja' })).not.toBeInTheDocument()
  })

  it('muestra lotes, sus entregas y permite entregar tags', async () => {
    mockFraccionamientos()
    server.use(
      http.get(`${baseUrl}/empresa/lotes-tags`, () =>
        HttpResponse.json({
          lotes: [
            {
              id: LOTE_ID,
              proveedor: 'TagMX',
              tipoDeTag: 'UHF',
              cantidad: 100,
              entregados: 20,
              disponibles: 80,
              creadoEn: '2026-12-01T12:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/lotes-tags/${LOTE_ID}/entregas`, () =>
        HttpResponse.json({
          entregas: [
            {
              id: 'e-1',
              fraccionamientoId: FRACC_ID,
              cantidad: 20,
              entregadaEn: '2026-12-02T12:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.post(`${baseUrl}/empresa/lotes-tags/${LOTE_ID}/entregas`, () =>
        HttpResponse.json(
          {
            id: 'e-2',
            loteId: LOTE_ID,
            fraccionamientoId: FRACC_ID,
            cantidad: 10,
            entregadaEn: '2026-12-05T12:00:00Z',
            disponiblesDelLote: 70,
          },
          { status: 201 },
        ),
      ),
    )

    const user = userEvent.setup()
    renderizar(['tecnico'], '/inventario?seccion=lotes')

    await user.click(await screen.findByRole('button', { name: /TagMX/i }))
    expect(await screen.findByText('20 tags')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Entregar tags' }))
    await elegirOpcion(user, screen.getByLabelText(/Fraccionamiento/i), 'Bosques del Sur')
    await user.type(screen.getByLabelText(/Cantidad a entregar/i), '10')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Entregar tags' }))

    await waitFor(() =>
      expect(screen.queryByRole('heading', { name: 'Entregar tags' })).not.toBeInTheDocument(),
    )
    expect(await screen.findByText('70')).toBeInTheDocument()
  })

  it('muestra aviso honesto cuando una página de Por atender viene vacía pero hay más páginas', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/estado-equipo`, ({ request }) => {
        llamadas += 1
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? '1')
        if (pagina === 1) {
          return HttpResponse.json({
            fraccionamientos: [],
            pagina: 1,
            porPagina: 50,
            total: 120,
          })
        }
        return HttpResponse.json({
          fraccionamientos: [
            {
              fraccionamientoId: FRACC_ID,
              nombreFraccionamiento: 'Bosques del Sur',
              controladoresSinLatido: [],
              certificadosPorVencer: [],
              lectoresConProblemas: [],
              tabletsSinSincronizar: [
                {
                  tabletId: 't-1',
                  casetaId: 'cas-1',
                  nombreCaseta: 'Caseta Norte',
                  ultimaSincronizacionEn: null,
                },
              ],
            },
          ],
          pagina: 2,
          porPagina: 50,
          total: 120,
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['soporte'], '/inventario?seccion=atencion')

    expect(await screen.findByText('Sin equipo por atender en esta página')).toBeInTheDocument()
    expect(screen.getByText(/Revise las demás páginas para conocer el resto/i)).toBeInTheDocument()
    expect(llamadas).toBe(1)

    await user.click(screen.getByRole('button', { name: 'Página siguiente' }))
    const enlace = await screen.findByRole('link', { name: 'Bosques del Sur' })
    expect(enlace).toHaveAttribute('href', `/fraccionamientos/${FRACC_ID}`)
    expect(screen.getByText('Nunca ha sincronizado')).toBeInTheDocument()
  })

  it('muestra reportes de falla incluyendo el texto retirado por conservación', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/reportes-equipo`, () =>
        HttpResponse.json({
          reportes: [
            {
              id: 'r-1',
              fraccionamientoId: FRACC_ID,
              nombreFraccionamiento: 'Bosques del Sur',
              equipoId: null,
              casetaId: 'cas-1',
              nombreCaseta: 'Principal',
              motivo: 'no_abre_la_pluma',
              texto: 'Detalle retirado por el plazo de conservación.',
              creadoEn: '2026-12-10T10:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
    )

    renderizar(['soporte'], '/inventario?seccion=reportes')

    expect(await screen.findByText('No abre la pluma')).toBeInTheDocument()
    expect(screen.getByText('Detalle retirado por el plazo de conservación.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Bosques del Sur' })).toHaveAttribute(
      'href',
      `/fraccionamientos/${FRACC_ID}`,
    )
  })

  it('muestra error con reintento en los diálogos de asignar equipo y entregar tags si falla la carga de fraccionamientos', async () => {
    let falloFracc = true
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () => {
        if (falloFracc) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({
          fraccionamientos: [
            {
              id: FRACC_ID,
              nombre: 'Bosques del Sur',
              municipio: 'Zapopan',
              estaActivo: true,
              creadoEn: '2026-01-01T12:00:00Z',
              administradoresVigentes: 1,
              cliente: null,
            },
          ],
          pagina: 1,
          porPagina: 50,
          total: 1,
        })
      }),
      http.get(`${baseUrl}/empresa/equipos`, () =>
        HttpResponse.json({
          equipos: [
            {
              id: EQUIPO_ID,
              tipo: 'controlador',
              modelo: 'IG-C100',
              numeroSerie: 'SER-01',
              costoEnCentavos: 250000,
              estado: 'en_almacen',
              asignacion: null,
              finGarantia: null,
              creadoEn: '2026-12-01T12:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/equipos/${EQUIPO_ID}`, () =>
        HttpResponse.json({
          id: EQUIPO_ID,
          tipo: 'controlador',
          modelo: 'IG-C100',
          numeroSerie: 'SER-01',
          costoEnCentavos: 250000,
          estado: 'en_almacen',
          asignacion: null,
          finGarantia: null,
          creadoEn: '2026-12-01T12:00:00Z',
        }),
      ),
      http.get(`${baseUrl}/empresa/equipos/${EQUIPO_ID}/movimientos`, () =>
        HttpResponse.json({ movimientos: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/lotes-tags`, () =>
        HttpResponse.json({
          lotes: [
            {
              id: LOTE_ID,
              proveedor: 'TagMX',
              tipoDeTag: 'RFID',
              cantidad: 100,
              entregados: 20,
              disponibles: 80,
              creadoEn: '2026-12-01T12:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/lotes-tags/${LOTE_ID}/entregas`, () =>
        HttpResponse.json({ entregas: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
    )

    const user = userEvent.setup()
    const vistaEquipos = renderizar(['tecnico'])

    await user.click(await screen.findByRole('button', { name: /IG-C100/i }))
    await user.click(await screen.findByRole('button', { name: 'Asignar' }))
    const dialogoAsignar = await screen.findByRole('dialog')
    const selectorAsignar = within(dialogoAsignar).getByLabelText(/Fraccionamiento/i)
    expect(selectorAsignar).toBeDisabled()
    expect(await within(dialogoAsignar).findByRole('button', { name: /Reintentar/i })).toBeInTheDocument()

    falloFracc = false
    await user.click(within(dialogoAsignar).getByRole('button', { name: /Reintentar/i }))
    await waitFor(() => expect(selectorAsignar).not.toBeDisabled())
    await user.click(selectorAsignar)
    expect(await screen.findByRole('option', { name: 'Bosques del Sur' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    vistaEquipos.unmount()

    falloFracc = true
    renderizar(['tecnico'], '/inventario?seccion=lotes')
    await user.click(await screen.findByRole('button', { name: /TagMX/i }))
    await user.click(await screen.findByRole('button', { name: 'Entregar tags' }))
    const dialogoTags = await screen.findByRole('dialog')
    const selectorTags = within(dialogoTags).getByLabelText(/Fraccionamiento/i)
    expect(selectorTags).toBeDisabled()
    expect(await within(dialogoTags).findByRole('button', { name: /Reintentar/i })).toBeInTheDocument()

    falloFracc = false
    await user.click(within(dialogoTags).getByRole('button', { name: /Reintentar/i }))
    await waitFor(() => expect(selectorTags).not.toBeDisabled())
    await user.click(selectorTags)
    expect(await screen.findByRole('option', { name: 'Bosques del Sur' })).toBeInTheDocument()
  })

  it('muestra «Asignar» en renglones en almacén o devuelto solo para dirección y técnico', async () => {
    const estados = [
      { id: '11111111-1111-4111-8111-111111111101', estado: 'en_almacen', serie: 'SER-ALM' },
      { id: '11111111-1111-4111-8111-111111111102', estado: 'devuelto', serie: 'SER-DEV' },
      { id: '11111111-1111-4111-8111-111111111103', estado: 'asignado', serie: 'SER-ASI' },
      { id: '11111111-1111-4111-8111-111111111104', estado: 'instalado', serie: 'SER-INS' },
      { id: '11111111-1111-4111-8111-111111111105', estado: 'en_reparacion', serie: 'SER-REP' },
      { id: '11111111-1111-4111-8111-111111111106', estado: 'perdido', serie: 'SER-PER' },
      { id: '11111111-1111-4111-8111-111111111107', estado: 'vendido', serie: 'SER-VEN' },
      { id: '11111111-1111-4111-8111-111111111108', estado: 'dado_de_baja', serie: 'SER-BAJ' },
    ] as const

    mockFraccionamientos()
    server.use(
      http.get(`${baseUrl}/empresa/equipos`, () =>
        HttpResponse.json({
          equipos: estados.map((fila) => ({
            id: fila.id,
            tipo: 'controlador',
            modelo: 'IG-C100',
            numeroSerie: fila.serie,
            costoEnCentavos: 250000,
            estado: fila.estado,
            asignacion:
              fila.estado === 'asignado' || fila.estado === 'instalado' || fila.estado === 'vendido'
                ? {
                    fraccionamientoId: FRACC_ID,
                    modalidad: fila.estado === 'vendido' ? 'venta' : 'renta',
                    fecha: '2026-12-10',
                    referenciaActa: 'ACTA-1',
                  }
                : null,
            finGarantia: null,
            creadoEn: '2026-12-01T12:00:00Z',
          })),
          pagina: 1,
          porPagina: 20,
          total: estados.length,
        }),
      ),
    )

    for (const papel of ['tecnico', 'direccion'] as const) {
      const vista = renderizar([papel])
      expect((await screen.findAllByText('SER-ALM'))[0]).toBeInTheDocument()
      const tabla = screen.getByRole('table')
      const botonesAsignar = within(tabla).getAllByRole('button', { name: /^Asignar / })
      expect(botonesAsignar).toHaveLength(2)
      expect(within(tabla).getByRole('button', { name: 'Asignar SER-ALM' })).toBeInTheDocument()
      expect(within(tabla).getByRole('button', { name: 'Asignar SER-DEV' })).toBeInTheDocument()
      vista.unmount()
    }

    for (const papel of ['operacion', 'soporte'] as const) {
      const vista = renderizar([papel])
      expect((await screen.findAllByText('SER-ALM'))[0]).toBeInTheDocument()
      const tabla = screen.getByRole('table')
      expect(within(tabla).queryByRole('button', { name: /Asignar/i })).not.toBeInTheDocument()
      vista.unmount()
    }
  })

  it('asigna desde el renglón sin abrir el detalle y resiste error de red y doble toque', async () => {
    let llamadasDetalle = 0
    let llamadasMovimientos = 0
    let intentosAsignar = 0
    let cuerpoEnviado: unknown
    let estadoActual: 'en_almacen' | 'asignado' = 'en_almacen'
    let liberarRespuesta: (() => void) | undefined

    mockFraccionamientos()
    server.use(
      http.get(`${baseUrl}/empresa/equipos`, () =>
        HttpResponse.json({
          equipos: [
            {
              id: EQUIPO_ID,
              tipo: 'controlador',
              modelo: 'IG-C100',
              numeroSerie: 'SER-01',
              costoEnCentavos: 250000,
              estado: estadoActual,
              asignacion:
                estadoActual === 'asignado'
                  ? {
                      fraccionamientoId: FRACC_ID,
                      modalidad: 'renta',
                      fecha: '2026-12-20',
                      referenciaActa: 'ACTA-FILA',
                    }
                  : null,
              finGarantia: null,
              creadoEn: '2026-12-01T12:00:00Z',
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/equipos/${EQUIPO_ID}`, () => {
        llamadasDetalle += 1
        return HttpResponse.json({})
      }),
      http.get(`${baseUrl}/empresa/equipos/${EQUIPO_ID}/movimientos`, () => {
        llamadasMovimientos += 1
        return HttpResponse.json({ movimientos: [], pagina: 1, porPagina: 20, total: 0 })
      }),
      http.post(`${baseUrl}/empresa/equipos/${EQUIPO_ID}/asignacion`, async ({ request }) => {
        intentosAsignar += 1
        cuerpoEnviado = await request.json()
        if (intentosAsignar === 1) {
          return HttpResponse.error()
        }
        await new Promise<void>((resolve) => {
          liberarRespuesta = resolve
        })
        estadoActual = 'asignado'
        return HttpResponse.json({
          id: EQUIPO_ID,
          tipo: 'controlador',
          modelo: 'IG-C100',
          numeroSerie: 'SER-01',
          costoEnCentavos: 250000,
          estado: 'asignado',
          asignacion: {
            fraccionamientoId: FRACC_ID,
            modalidad: 'renta',
            fecha: '2026-12-20',
            referenciaActa: 'ACTA-FILA',
          },
          finGarantia: null,
          creadoEn: '2026-12-01T12:00:00Z',
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['tecnico'])

    await user.click(await screen.findByRole('button', { name: 'Asignar SER-01' }))

    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).getByRole('heading', { name: 'Asignar equipo' })).toBeInTheDocument()
    expect(within(dialogo).getByText(/Controlador de pluma · IG-C100 \(SER-01\)/)).toBeInTheDocument()
    expect(within(dialogo).queryByText('Historial de movimientos')).not.toBeInTheDocument()
    expect(llamadasDetalle).toBe(0)
    expect(llamadasMovimientos).toBe(0)

    await elegirOpcion(
      user,
      within(dialogo).getByLabelText(/Fraccionamiento/i, { selector: '#asignar-equipo-fraccionamiento' }),
      'Bosques del Sur',
    )
    await user.type(within(dialogo).getByLabelText(/Referencia del acta/i), 'ACTA-FILA')
    const campoCodigo = within(dialogo).getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '111111')
    await user.click(within(dialogo).getByRole('button', { name: 'Asignar equipo' }))

    expect(await within(dialogo).findByRole('alert')).toBeInTheDocument()
    expect(intentosAsignar).toBe(1)

    await user.clear(campoCodigo)
    await user.type(campoCodigo, '222222')
    const botonEnviar = within(dialogo).getByRole('button', { name: 'Asignar equipo' })
    await user.click(botonEnviar)
    await user.click(botonEnviar)

    await waitFor(() => expect(intentosAsignar).toBe(2))
    expect(botonEnviar).toBeDisabled()

    liberarRespuesta?.()
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(cuerpoEnviado).toMatchObject({
      fraccionamientoId: FRACC_ID,
      modalidad: 'renta',
      referenciaActa: 'ACTA-FILA',
      codigo: '222222',
    })
    expect(await within(screen.getByRole('table')).findByText('Asignado')).toBeInTheDocument()
    expect(
      within(screen.getByRole('table')).queryByRole('button', { name: /Asignar/i }),
    ).not.toBeInTheDocument()
    expect(llamadasDetalle).toBe(0)
    expect(llamadasMovimientos).toBe(0)
  })

  it('tras registrar un equipo ofrece «Asignar ahora» con ese equipo elegido y reinicia el alta al reabrir', async () => {
    const NUEVO_ID = '44444444-4444-4444-8444-444444444444'
    let rutaAsignacion = ''
    let cuerpoAsignacion: unknown

    mockFraccionamientos()
    server.use(
      http.get(`${baseUrl}/empresa/equipos`, () =>
        HttpResponse.json({ equipos: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.post(`${baseUrl}/empresa/equipos`, () =>
        HttpResponse.json(
          {
            id: NUEVO_ID,
            tipo: 'controlador',
            modelo: 'IG-C200',
            numeroSerie: 'SER-NEW',
            costoEnCentavos: 350000,
            estado: 'en_almacen',
            asignacion: null,
            finGarantia: null,
            creadoEn: '2026-12-29T12:00:00Z',
          },
          { status: 201 },
        ),
      ),
      http.post(`${baseUrl}/empresa/equipos/:equipoId/asignacion`, async ({ params, request }) => {
        rutaAsignacion = String(params.equipoId)
        cuerpoAsignacion = await request.json()
        return HttpResponse.json({
          id: NUEVO_ID,
          tipo: 'controlador',
          modelo: 'IG-C200',
          numeroSerie: 'SER-NEW',
          costoEnCentavos: 350000,
          estado: 'asignado',
          asignacion: {
            fraccionamientoId: FRACC_ID,
            modalidad: 'renta',
            fecha: '2026-12-29',
            referenciaActa: 'ACTA-NEW',
          },
          finGarantia: null,
          creadoEn: '2026-12-29T12:00:00Z',
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['tecnico'])

    await user.click(await screen.findByRole('button', { name: /Registrar equipo/i }))
    await user.type(screen.getByLabelText(/Modelo/i), 'IG-C200')
    await user.type(
      screen.getByLabelText(/Número de serie/i, { selector: 'input#alta-equipo-serie' }),
      'SER-NEW',
    )
    await user.type(screen.getByLabelText(/Costo en pesos/i), '3500')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Registrar equipo' }))

    const dialogoExito = await screen.findByRole('dialog')
    expect(within(dialogoExito).getByRole('heading', { name: 'Equipo registrado' })).toBeInTheDocument()
    expect(within(dialogoExito).getByText(/Controlador de pluma · IG-C200 \(SER-NEW\)/)).toBeInTheDocument()
    expect(within(dialogoExito).getByRole('button', { name: 'Más tarde' })).toBeInTheDocument()
    await user.click(within(dialogoExito).getByRole('button', { name: 'Asignar ahora' }))

    const dialogoAsignar = await screen.findByRole('dialog')
    expect(within(dialogoAsignar).getByRole('heading', { name: 'Asignar equipo' })).toBeInTheDocument()
    expect(within(dialogoAsignar).getByText(/Controlador de pluma · IG-C200 \(SER-NEW\)/)).toBeInTheDocument()

    await elegirOpcion(
      user,
      within(dialogoAsignar).getByLabelText(/Fraccionamiento/i, {
        selector: '#asignar-equipo-fraccionamiento',
      }),
      'Bosques del Sur',
    )
    await user.type(within(dialogoAsignar).getByLabelText(/Referencia del acta/i), 'ACTA-NEW')
    await user.type(within(dialogoAsignar).getByLabelText(/Código de su autenticador/i), '654321')
    await user.click(within(dialogoAsignar).getByRole('button', { name: 'Asignar equipo' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(rutaAsignacion).toBe(NUEVO_ID)
    expect(cuerpoAsignacion).toMatchObject({
      fraccionamientoId: FRACC_ID,
      modalidad: 'renta',
      referenciaActa: 'ACTA-NEW',
      codigo: '654321',
    })

    // Reabrir «Registrar equipo» debe mostrar un formulario limpio, no el éxito anterior.
    await user.click(screen.getByRole('button', { name: /Registrar equipo/i }))
    const dialogoNuevo = await screen.findByRole('dialog')
    expect(within(dialogoNuevo).getByRole('heading', { name: 'Registrar equipo' })).toBeInTheDocument()
    expect(within(dialogoNuevo).getByLabelText(/Modelo/i)).toHaveValue('')
  })

  it('cierra el diálogo de éxito con Escape sin abrir la asignación', async () => {
    mockFraccionamientos()
    server.use(
      http.get(`${baseUrl}/empresa/equipos`, () =>
        HttpResponse.json({ equipos: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.post(`${baseUrl}/empresa/equipos`, () =>
        HttpResponse.json(
          {
            id: EQUIPO_ID,
            tipo: 'tablet',
            modelo: 'Tab-Z',
            numeroSerie: 'SER-ESC',
            costoEnCentavos: 400000,
            estado: 'en_almacen',
            asignacion: null,
            finGarantia: null,
            creadoEn: '2026-12-29T12:00:00Z',
          },
          { status: 201 },
        ),
      ),
    )

    const user = userEvent.setup()
    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: /Registrar equipo/i }))
    await user.type(screen.getByLabelText(/Modelo/i), 'Tab-Z')
    await user.type(
      screen.getByLabelText(/Número de serie/i, { selector: 'input#alta-equipo-serie' }),
      'SER-ESC',
    )
    await user.type(screen.getByLabelText(/Costo en pesos/i), '4000')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Registrar equipo' }))

    expect(await screen.findByRole('heading', { name: 'Equipo registrado' })).toBeInTheDocument()
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })
})
