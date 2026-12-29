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

import { anioActualEnCdmx } from '@/entities/jornada/utils/fechas-y-nombres'
import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'
import type { Papel, Sesion } from '@/entities/sesion/types'
import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'
import { elegirOpcion } from '@/testing/select'

import { PaginaJornada } from './pagina-jornada'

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
  )
}

function mockFicha(zonaHoraria = 'America/Mexico_City') {
  server.use(
    http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () =>
      HttpResponse.json({
        fraccionamiento: {
          id: 'f-1',
          nombre: 'Bosques del Valle',
          domicilio: {
            calle: 'Av. Central',
            numeroExterior: '10',
            numeroInterior: null,
            colonia: 'Centro',
            codigoPostal: '72000',
            municipio: 'Puebla',
            entidadFederativaClave: 'PUE',
          },
          zonaHoraria,
          estaActivo: true,
          creadoEn: '2026-10-01T15:00:00Z',
          actualizadoEn: '2026-10-01T15:00:00Z',
          tienePerimetro: false,
          permiteGuardiasPropios: false,
        },
        cliente: null,
        administradores: [],
      }),
    ),
  )
}

function renderizar(papeles: Papel[], rutaInicial = '/jornada') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles))

  const rootRoute = createRootRoute()
  const privadoRoute = createRoute({ getParentRoute: () => rootRoute, id: '_privado' })
  const rutaJornada = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/jornada',
    validateSearch: (search: Record<string, unknown>) => ({
      seccion:
        search.seccion === 'asistencia' || search.seccion === 'aclaraciones' || search.seccion === 'limites'
          ? search.seccion
          : undefined,
      fraccionamientoId: typeof search.fraccionamientoId === 'string' ? search.fraccionamientoId : undefined,
      desde: typeof search.desde === 'string' ? search.desde : undefined,
      hasta: typeof search.hasta === 'string' ? search.hasta : undefined,
      pagina: typeof search.pagina === 'number' ? search.pagina : undefined,
      anio: typeof search.anio === 'number' ? search.anio : undefined,
    }),
    component: PaginaJornada,
  })
  const history = createMemoryHistory({ initialEntries: [rutaInicial] })
  const router = createRouter({
    routeTree: rootRoute.addChildren([privadoRoute.addChildren([rutaJornada])]),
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

describe('PaginaJornada', () => {
  it('bloquea papeles sin permiso sin consultar asistencia ni límites', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/asistencia`, () => {
        llamadas += 1
        return HttpResponse.json({ filas: [], pagina: 1, porPagina: 20, total: 0 })
      }),
      http.get(`${baseUrl}/empresa/limites-jornada/:anio`, () => {
        llamadas += 1
        return problemHttpResponse(404, 'no-encontrado')
      }),
    )

    renderizar(['soporte'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('oculta límites de jornada a coordinación de guardias y bloquea acceso directo por URL', async () => {
    mockFraccionamientos()
    let llamadasLimites = 0
    server.use(
      http.get(`${baseUrl}/empresa/limites-jornada/:anio`, () => {
        llamadasLimites += 1
        return problemHttpResponse(404, 'no-encontrado')
      }),
    )

    const { rerender } = renderizar(['coordinacion_guardias'])

    expect(await screen.findByRole('tab', { name: 'Asistencia' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Límites de jornada' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Exportar/i })).not.toBeInTheDocument()
    expect(screen.queryByText(/Jornada máxima: 48 h/i)).not.toBeInTheDocument()
    expect(llamadasLimites).toBe(0)

    rerender(<div />)
    renderizar(['coordinacion_guardias'], '/jornada?seccion=limites')
    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(llamadasLimites).toBe(0)
  })

  it('pide elegir fraccionamiento sin llamar al API y valida el rango de 93 días', async () => {
    mockFraccionamientos()
    let llamadasAsistencia = 0
    server.use(
      http.get(`${baseUrl}/empresa/asistencia`, () => {
        llamadasAsistencia += 1
        return HttpResponse.json({ filas: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )

    const user = userEvent.setup()
    const { router } = renderizar(['direccion'])

    expect(await screen.findByText('Elija un fraccionamiento')).toBeInTheDocument()
    expect(llamadasAsistencia).toBe(0)

    await waitFor(() => expect(screen.getByLabelText(/Fraccionamiento/i)).not.toBeDisabled())
    await elegirOpcion(user, screen.getByLabelText(/Fraccionamiento/i), 'Bosques del Valle')
    await user.clear(screen.getByLabelText(/Desde/i))
    await user.type(screen.getByLabelText(/Desde/i), '2026-01-01')
    await user.clear(screen.getByLabelText(/Hasta/i))
    await user.type(screen.getByLabelText(/Hasta/i), '2026-06-01')
    await user.click(screen.getByRole('button', { name: 'Consultar' }))

    expect(await screen.findByText('El rango de fechas no puede pasar de 93 días.')).toBeInTheDocument()
    expect(llamadasAsistencia).toBe(0)
    expect(router.state.location.search).toEqual({})
  })

  it('muestra asistencia con nombres de guardias en múltiples páginas, casetas, avisos y zona horaria', async () => {
    mockFraccionamientos()
    mockFicha('America/Tijuana')
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/guardias`, ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? '1')
        if (pagina === 1) {
          return HttpResponse.json({
            guardias: [
              {
                id: 'g-1',
                nombre: 'Pedro López',
                tieneCuenta: true,
                estaVigente: true,
                creadoEn: '2026-08-01T14:00:00Z',
                estaEnLaPlantilla: true,
              },
            ],
            pagina: 1,
            porPagina: 50,
            total: 2,
          })
        }
        return HttpResponse.json({
          guardias: [
            {
              id: 'g-2',
              nombre: 'Lucía Méndez',
              tieneCuenta: false,
              estaVigente: true,
              creadoEn: '2026-08-01T14:00:00Z',
              estaEnLaPlantilla: false,
            },
          ],
          pagina: 2,
          porPagina: 50,
          total: 2,
        })
      }),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`, () =>
        HttpResponse.json({
          casetas: [
            {
              id: 'c-1',
              nombre: 'Caseta Poniente',
              tipoRed: 'ethernet',
              carriles: [],
              controladores: [],
              tablets: [],
            },
          ],
        }),
      ),
      http.get(`${baseUrl}/empresa/asistencia`, () =>
        HttpResponse.json({
          filas: [
            {
              fraccionamientoId: 'f-1',
              casetaId: 'c-1',
              guardiaEmpresaId: null,
              estado: 'asistio',
              turnoProgramado: {
                id: 'tp-1',
                inicio: '2026-12-23T15:00:00Z',
                fin: '2026-12-24T03:00:00Z',
                seProgramoDespuesDeEmpezar: false,
              },
              turnosReales: [
                {
                  id: 'tr-1',
                  guardiaId: 'g-2',
                  iniciadoEn: '2026-12-23T15:10:00Z',
                  terminadoEn: null,
                  recibidoEn: '2026-12-23T17:00:00Z',
                  esHoraInformadaPorLaTablet: true,
                },
              ],
              esHoraInformadaPorLaTablet: true,
              debeRevisarse: true,
              retardoMinutos: 75,
              minutosTrabajados: 495,
              minutosCubiertos: 480,
            },
            {
              fraccionamientoId: 'f-1',
              casetaId: 'c-historica',
              guardiaEmpresaId: null,
              estado: 'falta',
              turnoProgramado: {
                id: 'tp-2',
                inicio: '2026-12-22T15:00:00Z',
                fin: '2026-12-23T03:00:00Z',
                seProgramoDespuesDeEmpezar: false,
              },
              turnosReales: [],
              esHoraInformadaPorLaTablet: false,
              debeRevisarse: false,
              retardoMinutos: null,
              minutosTrabajados: 0,
              minutosCubiertos: 0,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 2,
        }),
      ),
    )

    renderizar(['direccion'], '/jornada?fraccionamientoId=f-1&desde=2026-12-17&hasta=2026-12-23')

    expect(await screen.findByText('Lucía Méndez')).toBeInTheDocument()
    expect(screen.getByText('Caseta Poniente')).toBeInTheDocument()
    expect(screen.getByText('Caseta 1')).toBeInTheDocument()
    expect(screen.queryByText('c-historica')).not.toBeInTheDocument()
    expect(
      screen.getByText('Las horas se muestran en la zona horaria del fraccionamiento (America/Tijuana).'),
    ).toBeInTheDocument()
    expect(screen.getByText('1 h 15 min')).toBeInTheDocument()
    expect(screen.getByText('8 h 15 min')).toBeInTheDocument()
    expect(screen.getByText('8 h')).toBeInTheDocument()
    expect(screen.getByText('Por revisar: turno real de más de 24 h')).toBeInTheDocument()
    expect(screen.getByText('Hora informada por la tablet distinta a la de llegada')).toBeInTheDocument()
    expect(screen.getByText('Asistió')).toBeInTheDocument()
    expect(screen.getByText('Falta')).toBeInTheDocument()
    expect(screen.getByText('En curso')).toBeInTheDocument()
  })

  it('muestra la tabla con textos neutros si falla la consulta de nombres y oculta casetas a coordinación', async () => {
    mockFraccionamientos()
    mockFicha('America/Mexico_City')
    let llamoCasetas = false
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/guardias`, () =>
        problemHttpResponse(500, 'error-interno'),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`, () => {
        llamoCasetas = true
        return HttpResponse.json({ casetas: [] })
      }),
      http.get(`${baseUrl}/empresa/asistencia`, () =>
        HttpResponse.json({
          filas: [
            {
              fraccionamientoId: 'f-1',
              casetaId: 'c-99',
              guardiaEmpresaId: null,
              estado: 'sin_programar',
              turnoProgramado: null,
              turnosReales: [
                {
                  id: 'tr-9',
                  guardiaId: 'g-desconocido',
                  iniciadoEn: '2026-12-23T13:00:00Z',
                  terminadoEn: '2026-12-23T21:00:00Z',
                  recibidoEn: '2026-12-23T13:00:00Z',
                  esHoraInformadaPorLaTablet: false,
                },
              ],
              esHoraInformadaPorLaTablet: false,
              debeRevisarse: false,
              retardoMinutos: null,
              minutosTrabajados: 480,
              minutosCubiertos: 0,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
    )

    renderizar(['coordinacion_guardias'], '/jornada?fraccionamientoId=f-1&desde=2026-12-17&hasta=2026-12-23')

    expect(await screen.findByText('Guardia del fraccionamiento')).toBeInTheDocument()
    expect(screen.getByText('Caseta 1')).toBeInTheDocument()
    expect(screen.queryByText('g-desconocido')).not.toBeInTheDocument()
    expect(screen.queryByText('c-99')).not.toBeInTheDocument()
    expect(llamoCasetas).toBe(false)
  })

  it('redirige con replace si la página de asistencia está fuera de rango y muestra error con reintento', async () => {
    mockFraccionamientos()
    mockFicha()
    let fallo = true
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/guardias`, () =>
        HttpResponse.json({ guardias: [], pagina: 1, porPagina: 50, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`, () => HttpResponse.json({ casetas: [] })),
      http.get(`${baseUrl}/empresa/asistencia`, ({ request }) => {
        if (fallo) return problemHttpResponse(500, 'error-interno')
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? '1')
        if (pagina === 2) {
          return HttpResponse.json({
            filas: [
              {
                fraccionamientoId: 'f-1',
                casetaId: 'c-1',
                guardiaEmpresaId: null,
                estado: 'justificada',
                turnoProgramado: null,
                turnosReales: [],
                esHoraInformadaPorLaTablet: false,
                debeRevisarse: false,
                retardoMinutos: null,
                minutosTrabajados: 0,
                minutosCubiertos: 0,
              },
            ],
            pagina: 2,
            porPagina: 20,
            total: 21,
          })
        }
        return HttpResponse.json({ filas: [], pagina, porPagina: 20, total: 21 })
      }),
    )

    const user = userEvent.setup()
    const { router, history } = renderizar(
      ['direccion'],
      '/jornada?fraccionamientoId=f-1&desde=2026-12-17&hasta=2026-12-23&pagina=99',
    )

    expect(await screen.findByRole('button', { name: /Reintentar/i })).toBeInTheDocument()
    fallo = false
    await user.click(screen.getByRole('button', { name: /Reintentar/i }))

    expect(await screen.findByText('Justificada')).toBeInTheDocument()
    expect(router.state.location.search).toEqual({
      fraccionamientoId: 'f-1',
      desde: '2026-12-17',
      hasta: '2026-12-23',
      pagina: 2,
    })
    expect(history.length).toBe(1)
  })

  it('conserva la pestaña de aclaraciones con marca de datos de prueba', async () => {
    mockFraccionamientos()
    const user = userEvent.setup()
    const { router } = renderizar(['coordinacion_guardias'])

    await user.click(await screen.findByRole('tab', { name: /Aclaraciones/i }))

    expect(await screen.findByText('Aclaraciones de los guardias')).toBeInTheDocument()
    expect(router.state.location.search).toEqual({ seccion: 'aclaraciones' })
  })

  it('gestiona límites de jornada: 404 como estado vacío sin reintento, captura con decimales y errores por campo', async () => {
    const avisoSpy = vi.spyOn(toast, 'success')
    const anioActual = anioActualEnCdmx()
    let consultasAnioActual = 0
    let capturados: { jornadaSemanalHoras: number; horasExtraSemanalesHoras: number } | null = null
    let rechazarSiguientePut = true

    server.use(
      http.get(`${baseUrl}/empresa/limites-jornada/:anio`, ({ params }) => {
        if (Number(params.anio) === anioActual) {
          consultasAnioActual += 1
          if (!capturados) return problemHttpResponse(404, 'no-encontrado')
          return HttpResponse.json({
            anio: anioActual,
            ...capturados,
            capturadoEn: '2026-12-23T18:00:00Z',
          })
        }
        return HttpResponse.json({
          anio: Number(params.anio),
          jornadaSemanalHoras: 48,
          horasExtraSemanalesHoras: 9,
          capturadoEn: '2025-01-05T18:00:00Z',
        })
      }),
      http.put(`${baseUrl}/empresa/limites-jornada/:anio`, async ({ params, request }) => {
        const body = (await request.json()) as {
          jornadaSemanalHoras: number
          horasExtraSemanalesHoras: number
        }
        if (rechazarSiguientePut) {
          rechazarSiguientePut = false
          return problemHttpResponse(422, 'validacion', {
            errores: [{ campo: 'horasExtraSemanalesHoras', mensaje: 'Tope fuera de regla.' }],
          })
        }
        capturados = body
        return HttpResponse.json({
          anio: Number(params.anio),
          ...body,
          capturadoEn: '2026-12-23T18:00:00Z',
        })
      }),
    )

    const user = userEvent.setup()
    renderizar(['direccion'], '/jornada?seccion=limites')

    expect(await screen.findByText(`Sin límites capturados para ${anioActual}`)).toBeInTheDocument()
    expect(consultasAnioActual).toBe(1)

    await user.click(screen.getByRole('button', { name: 'Capturar límites' }))
    expect(screen.queryByLabelText(/Código de su autenticador/i)).not.toBeInTheDocument()

    const campoJornada = screen.getByLabelText(/Jornada máxima semanal/i)
    const campoExtra = screen.getByLabelText(/Tope de horas extra semanales/i)
    await user.type(campoJornada, '44.5')
    await user.type(campoExtra, '9.5')
    await user.click(screen.getByRole('button', { name: 'Guardar límites' }))

    expect(await screen.findByText('Tope fuera de regla.')).toBeInTheDocument()
    await waitFor(() => expect(campoExtra).toHaveFocus())

    await user.click(screen.getByRole('button', { name: 'Guardar límites' }))

    await waitFor(() => expect(avisoSpy).toHaveBeenCalledWith(`Límites de ${anioActual} guardados`))
    expect(await screen.findByText('44.5 h')).toBeInTheDocument()
    expect(screen.getByText('9.5 h')).toBeInTheDocument()

    // Cambiar límites sin cambios avisa y no llama al API.
    await user.click(screen.getByRole('button', { name: 'Cambiar límites' }))
    await user.click(screen.getByRole('button', { name: 'Guardar límites' }))
    expect(await screen.findByText('No hay cambios por guardar.')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Cancelar' }))

    // Cambiar a otro año consulta ese año.
    await elegirOpcion(user, screen.getByLabelText('Año'), '2025')
    expect(await screen.findByText('48 h')).toBeInTheDocument()
    expect(screen.getByText('9 h')).toBeInTheDocument()

    avisoSpy.mockRestore()
  })

  it('muestra error con reintento cuando falla la carga de fraccionamientos en asistencia', async () => {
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
    renderizar(['direccion'])

    expect(await screen.findByRole('button', { name: /Reintentar/i })).toBeInTheDocument()
    expect(screen.getByLabelText(/Fraccionamiento/i)).toBeDisabled()

    fallo = false
    await user.click(screen.getByRole('button', { name: /Reintentar/i }))

    await waitFor(() => expect(screen.getByLabelText(/Fraccionamiento/i)).not.toBeDisabled())
    await user.click(screen.getByLabelText(/Fraccionamiento/i))
    expect(await screen.findByRole('option', { name: 'Bosques del Valle' })).toBeInTheDocument()
  })

  it('limpia también lo escrito y aún no aplicado en los filtros de asistencia', async () => {
    mockFraccionamientos()
    const user = userEvent.setup()
    const { router } = renderizar(['direccion'])

    const campoFracc = await screen.findByLabelText(/Fraccionamiento/i)
    await waitFor(() => expect(campoFracc).not.toBeDisabled())
    const campoDesde = screen.getByLabelText(/Desde/i)
    const campoHasta = screen.getByLabelText(/Hasta/i)
    const desdeInicial = (campoDesde as HTMLInputElement).value
    const hastaInicial = (campoHasta as HTMLInputElement).value

    await elegirOpcion(user, campoFracc, 'Bosques del Valle')
    await user.clear(campoDesde)
    await user.type(campoDesde, '2026-01-01')
    await user.clear(campoHasta)
    await user.type(campoHasta, '2026-06-01')
    await user.click(screen.getByRole('button', { name: 'Consultar' }))

    expect(await screen.findByText('El rango de fechas no puede pasar de 93 días.')).toBeInTheDocument()
    expect(router.state.location.search).toEqual({})

    await user.click(screen.getByRole('button', { name: 'Limpiar' }))

    expect(campoFracc).toHaveTextContent('Seleccione un fraccionamiento')
    expect(campoDesde).toHaveValue(desdeInicial)
    expect(campoHasta).toHaveValue(hastaInicial)
    expect(screen.queryByText('El rango de fechas no puede pasar de 93 días.')).not.toBeInTheDocument()
  })
})
