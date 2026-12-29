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

import { fechaHoyGuardias } from '@/entities/guardia-empresa/types'
import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'
import type { Papel, Sesion } from '@/entities/sesion/types'
import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'
import { elegirOpcion } from '@/testing/select'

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

function mockFraccionamiento() {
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
      seccion:
        search.seccion === 'plantilla' || search.seccion === 'retiros' || search.seccion === 'cobertura'
          ? search.seccion
          : undefined,
      estado:
        search.estado === 'asignado' ||
        search.estado === 'sin_asignar' ||
        search.estado === 'dado_de_baja' ||
        search.estado === 'baja_incompleta'
          ? search.estado
          : undefined,
      fraccionamientoId: typeof search.fraccionamientoId === 'string' ? search.fraccionamientoId : undefined,
      numeroEmpleado: typeof search.numeroEmpleado === 'string' ? search.numeroEmpleado : undefined,
      desde: typeof search.desde === 'string' ? search.desde : undefined,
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
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>,
    ),
  }
}

describe('PaginaGuardias', () => {
  it('bloquea papeles sin permiso sin consultar plantilla, retiros, cobertura ni fraccionamientos', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/guardias`, () => {
        llamadas += 1
        return HttpResponse.json({ guardias: [], pagina: 1, porPagina: 20, total: 0 })
      }),
      http.get(`${baseUrl}/empresa/retiros-guardia`, () => {
        llamadas += 1
        return HttpResponse.json({ retiros: [], pagina: 1, porPagina: 20, total: 0 })
      }),
      http.get(`${baseUrl}/empresa/fraccionamientos`, () => {
        llamadas += 1
        return HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 50, total: 0 })
      }),
      http.get(`${baseUrl}/empresa/fraccionamientos/:id/cobertura`, () => {
        llamadas += 1
        return HttpResponse.json({ zonaHoraria: 'America/Mexico_City', dias: [] })
      }),
    )

    renderizar(['soporte'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('abre Plantilla como primera pestaña con datos reales, filtros y sin íconos de datos de prueba', async () => {
    mockFraccionamiento()
    const consultas: string[] = []
    server.use(
      http.get(`${baseUrl}/empresa/guardias`, ({ request }) => {
        consultas.push(request.url)
        const url = new URL(request.url)
        if (url.searchParams.get('estado') === 'baja_incompleta') {
          return HttpResponse.json({ guardias: [], pagina: 1, porPagina: 20, total: 0 })
        }
        return HttpResponse.json({
          guardias: [
            {
              id: 'ge-1',
              numeroEmpleado: 'IG-0142',
              nombre: 'José Luis Hernández',
              tieneCuenta: false,
              estado: 'asignado',
              fechaAltaLaboral: '2026-01-15',
              fechaBajaLaboral: null,
              asignacionesVigentes: 2,
            },
            {
              id: 'ge-2',
              numeroEmpleado: 'IG-0199',
              nombre: '',
              tieneCuenta: true,
              estado: 'baja_incompleta',
              fechaAltaLaboral: '2025-11-01',
              fechaBajaLaboral: '2026-12-20',
              asignacionesVigentes: 0,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 2,
        })
      }),
    )

    const user = userEvent.setup()
    const { router } = renderizar(['coordinacion_guardias'])

    const pestanas = (await screen.findAllByRole('tab')).map((tab) => tab.textContent)
    expect(pestanas).toEqual(['Plantilla', 'Retiros', 'Cobertura'])
    expect(screen.queryByRole('img', { name: /datos de prueba/i })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Nuevo guardia/i })).toBeInTheDocument()

    expect(await screen.findByText('IG-0142')).toBeInTheDocument()
    expect(screen.getByText('José Luis Hernández')).toBeInTheDocument()
    expect(screen.getByText('Asignado')).toBeInTheDocument()
    expect(screen.getByText('2 vigentes')).toBeInTheDocument()
    expect(screen.getByText('Sin nombre')).toBeInTheDocument()
    expect(screen.getByText('Baja incompleta')).toBeInTheDocument()

    await elegirOpcion(user, screen.getByLabelText('Estado'), 'Baja incompleta')
    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        estado: 'baja_incompleta',
      }),
    )
    expect(await screen.findByText('Ningún guardia coincide con los filtros')).toBeInTheDocument()
    expect(consultas.some((url) => url.includes('estado=baja_incompleta'))).toBe(true)

    await user.click(screen.getAllByRole('button', { name: 'Limpiar filtros' })[0]!)
    await waitFor(() => expect(router.state.location.search).toEqual({}))
    expect(await screen.findByText('IG-0142')).toBeInTheDocument()
  })

  it('muestra error con reintento y estado vacío en plantilla', async () => {
    let fallo = true
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos`, () =>
        HttpResponse.json({ fraccionamientos: [], pagina: 1, porPagina: 50, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/guardias`, () => {
        if (fallo) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({ guardias: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )

    const user = userEvent.setup()
    renderizar(['direccion'])

    expect(await screen.findByRole('button', { name: /Reintentar/i })).toBeInTheDocument()
    fallo = false
    await user.click(screen.getByRole('button', { name: /Reintentar/i }))

    expect(await screen.findByText('Sin guardias en la plantilla')).toBeInTheDocument()
  })

  it('valida campos del alta, marca 409 y 422 en su campo y ofrece asignar ahora con PIN único', async () => {
    const avisoSpy = vi.spyOn(toast, 'success')
    mockFraccionamiento()
    let intentoAlta = 0
    const hoy = fechaHoyGuardias()

    server.use(
      http.get(`${baseUrl}/empresa/guardias`, () =>
        HttpResponse.json({ guardias: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.post(`${baseUrl}/empresa/guardias`, () => {
        intentoAlta += 1
        if (intentoAlta === 1) {
          return problemHttpResponse(409, 'conflicto', {
            detail: 'Conflicto',
            errores: [
              { campo: 'numeroEmpleado', mensaje: 'Ya existe un guardia con ese número de empleado.' },
            ],
          })
        }
        if (intentoAlta === 2) {
          return problemHttpResponse(422, 'validacion', {
            detail: 'Datos inválidos',
            errores: [{ campo: 'curp', mensaje: 'La CURP no es válida.' }],
          })
        }
        return HttpResponse.json(
          {
            id: 'ge-nuevo',
            numeroEmpleado: 'IG-0500',
            nombre: 'Laura Méndez',
            tieneCuenta: false,
            estado: 'sin_asignar',
            fechaAltaLaboral: '2026-12-01',
            fechaBajaLaboral: null,
            telefono: '+525512345678',
            curp: 'MELG••••••••••••09',
            avisoCurp: null,
            puesto: 'Guardia de caseta',
            fechaAceptacionRegistro: null,
            asignaciones: [],
          },
          { status: 201 },
        )
      }),
      http.post(`${baseUrl}/empresa/guardias/ge-nuevo/asignaciones`, () =>
        HttpResponse.json(
          {
            id: 'asig-1',
            fraccionamientoId: 'f-1',
            guardiaId: 'g-1',
            inicio: hoy,
            fin: null,
            terminadaEn: null,
            comoTermino: null,
            avisos: [
              {
                codigo: 'retirado-antes-por-la-administracion',
                texto: 'Esta administración lo retiró anteriormente.',
              },
            ],
            pin: '839201',
          },
          { status: 201 },
        ),
      ),
    )

    const user = userEvent.setup()
    const { queryClient, router } = renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: /Nuevo guardia/i }))
    const dialogo = await screen.findByRole('dialog')

    // Validación en cliente de campos obligatorios y formatos.
    await user.type(within(dialogo).getByLabelText(/Número de empleado/i), 'IG-0500')
    await user.type(within(dialogo).getByLabelText(/Puesto/i), 'Guardia de caseta')
    await user.type(within(dialogo).getByLabelText(/Nombre completo/i), 'Laura Méndez')
    await user.type(within(dialogo).getByLabelText(/Teléfono de contacto/i), '5512345678')
    await user.type(within(dialogo).getByLabelText(/CURP/i), 'INVALIDA')
    await user.type(within(dialogo).getByLabelText(/Fecha de alta laboral/i), '2026-12-01')
    await user.type(within(dialogo).getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(within(dialogo).getByRole('button', { name: 'Dar de alta' }))

    expect(
      await within(dialogo).findByText('Incluya el código de país, por ejemplo +525512345678.'),
    ).toBeInTheDocument()
    expect(within(dialogo).getByText('Ingrese una CURP válida de 18 caracteres.')).toBeInTheDocument()
    expect(intentoAlta).toBe(0)

    await user.clear(within(dialogo).getByLabelText(/Teléfono de contacto/i))
    await user.type(within(dialogo).getByLabelText(/Teléfono de contacto/i), '+525512345678')
    await user.clear(within(dialogo).getByLabelText(/CURP/i))
    await user.type(within(dialogo).getByLabelText(/CURP/i), 'MELG900101MPLRNR09')

    // Primer envío: 409 en numeroEmpleado.
    await user.click(within(dialogo).getByRole('button', { name: 'Dar de alta' }))
    expect(
      await within(dialogo).findByText('Ya existe un guardia con ese número de empleado.'),
    ).toBeInTheDocument()
    expect(within(dialogo).getByLabelText(/Código de su autenticador/i)).toHaveValue('')

    // Segundo envío: 422 en curp.
    await user.type(within(dialogo).getByLabelText(/Código de su autenticador/i), '234567')
    await user.click(within(dialogo).getByRole('button', { name: 'Dar de alta' }))
    expect(await within(dialogo).findByText('La CURP no es válida.')).toBeInTheDocument()

    // Tercer envío: éxito, ofrece Asignar ahora y Más tarde.
    await user.type(within(dialogo).getByLabelText(/Código de su autenticador/i), '345678')
    await user.click(within(dialogo).getByRole('button', { name: 'Dar de alta' }))

    expect(await within(dialogo).findByText('Guardia registrado en la plantilla')).toBeInTheDocument()
    expect(within(dialogo).getByRole('button', { name: 'Más tarde' })).toBeInTheDocument()
    await user.click(within(dialogo).getByRole('button', { name: 'Asignar ahora' }))

    // Asignar hoy devuelve PIN único y aviso previo.
    const dialogoAsignar = await screen.findByRole('dialog')
    await elegirOpcion(user, within(dialogoAsignar).getByLabelText(/Fraccionamiento/i), 'Bosques del Valle')
    await user.type(within(dialogoAsignar).getByLabelText(/Código de su autenticador/i), '112233')
    await user.click(within(dialogoAsignar).getByRole('button', { name: 'Asignar guardia' }))

    expect(await within(dialogoAsignar).findByText('839201')).toBeInTheDocument()
    expect(
      within(dialogoAsignar).getByText('Entregue este PIN al guardia. No se vuelve a mostrar.'),
    ).toBeInTheDocument()
    expect(within(dialogoAsignar).getByRole('button', { name: 'Copiar' })).toBeInTheDocument()
    // Escape no lo cierra: el PIN no se puede volver a consultar.
    await user.keyboard('{Escape}')
    expect(within(dialogoAsignar).getByText('839201')).toBeInTheDocument()
    expect(
      within(dialogoAsignar).getByText('Esta administración lo retiró anteriormente.'),
    ).toBeInTheDocument()
    expect(avisoSpy).not.toHaveBeenCalledWith(expect.stringContaining('839201'))
    expect(JSON.stringify(router.state.location)).not.toContain('839201')
    expect(
      JSON.stringify(
        queryClient
          .getQueryCache()
          .getAll()
          .map((q) => q.state.data),
      ),
    ).not.toContain('839201')

    await user.click(within(dialogoAsignar).getByRole('button', { name: 'Cerrar' }))
    await waitFor(() => expect(screen.queryByText('839201')).not.toBeInTheDocument())
    avisoSpy.mockRestore()
  })

  it('explica cuándo habrá PIN en una asignación futura', async () => {
    mockFraccionamiento()
    server.use(
      http.get(`${baseUrl}/empresa/guardias`, () =>
        HttpResponse.json({
          guardias: [
            {
              id: 'ge-1',
              numeroEmpleado: 'IG-0142',
              nombre: 'Marco Ruiz',
              tieneCuenta: false,
              estado: 'sin_asignar',
              fechaAltaLaboral: '2026-01-15',
              fechaBajaLaboral: null,
              asignacionesVigentes: 0,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/guardias/ge-1`, () =>
        HttpResponse.json({
          id: 'ge-1',
          numeroEmpleado: 'IG-0142',
          nombre: 'Marco Ruiz',
          tieneCuenta: false,
          estado: 'sin_asignar',
          fechaAltaLaboral: '2026-01-15',
          fechaBajaLaboral: null,
          telefono: '+525512345678',
          curp: 'RUIM••••••••••••01',
          avisoCurp: null,
          puesto: 'Guardia',
          fechaAceptacionRegistro: null,
          asignaciones: [],
        }),
      ),
      http.post(`${baseUrl}/empresa/guardias/ge-1/asignaciones`, () =>
        HttpResponse.json(
          {
            id: 'asig-fut',
            fraccionamientoId: 'f-1',
            guardiaId: null,
            inicio: '2027-01-15',
            fin: null,
            terminadaEn: null,
            comoTermino: null,
            avisos: [],
          },
          { status: 201 },
        ),
      ),
    )

    const user = userEvent.setup()
    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: 'Ver ficha' }))
    await user.click(await screen.findByRole('button', { name: 'Asignar a un fraccionamiento' }))

    const dialogo = await screen.findByRole('dialog')
    await elegirOpcion(user, within(dialogo).getByLabelText(/Fraccionamiento/i), 'Bosques del Valle')
    await user.clear(within(dialogo).getByLabelText(/Fecha de inicio/i))
    await user.type(within(dialogo).getByLabelText(/Fecha de inicio/i), '2027-01-15')
    await user.type(within(dialogo).getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(within(dialogo).getByRole('button', { name: 'Asignar guardia' }))

    expect(
      await within(dialogo).findByText(/todavía no hay PIN\..*use «Restablecer PIN» para obtener el PIN/i),
    ).toBeInTheDocument()
  })

  it('muestra la ficha con asignaciones agrupadas, aviso de CURP, editar/baja incompletos y terminar asignación', async () => {
    mockFraccionamiento()
    let llamoCurp = false
    let intentoPatch = 0
    let intentoBaja = 0
    let finLlamado = false

    const fichaInicial = {
      id: 'ge-1',
      numeroEmpleado: 'IG-0142',
      nombre: 'Sofía Castro',
      tieneCuenta: false,
      estado: 'asignado',
      fechaAltaLaboral: '2026-01-15',
      fechaBajaLaboral: null,
      telefono: '+525598765432',
      curp: null,
      avisoCurp: 'Capture de nuevo la CURP de este guardia para completar su ficha.',
      puesto: 'Guardia',
      fechaAceptacionRegistro: null,
      asignaciones: [
        {
          id: 'asig-vig',
          fraccionamientoId: 'f-1',
          guardiaId: 'g-1',
          inicio: '2026-02-01',
          fin: null,
          terminadaEn: null,
          comoTermino: null,
        },
        {
          id: 'asig-fut',
          fraccionamientoId: 'f-1',
          guardiaId: null,
          inicio: '2027-02-01',
          fin: '2027-03-01',
          terminadaEn: null,
          comoTermino: null,
        },
        {
          id: 'asig-term',
          fraccionamientoId: 'f-1',
          guardiaId: 'g-0',
          inicio: '2025-01-01',
          fin: '2025-12-31',
          terminadaEn: '2025-12-31T23:59:59Z',
          comoTermino: 'vencimiento',
        },
      ],
    }

    server.use(
      http.get(`${baseUrl}/empresa/guardias`, () =>
        HttpResponse.json({
          guardias: [
            {
              id: 'ge-1',
              numeroEmpleado: 'IG-0142',
              nombre: 'Sofía Castro',
              tieneCuenta: false,
              estado: 'asignado',
              fechaAltaLaboral: '2026-01-15',
              fechaBajaLaboral: null,
              asignacionesVigentes: 1,
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/guardias/ge-1`, () => HttpResponse.json(fichaInicial)),
      http.post(`${baseUrl}/empresa/guardias/ge-1/curp`, () => {
        llamoCurp = true
        return HttpResponse.json({ curp: 'X', avisoCurp: null })
      }),
      http.patch(`${baseUrl}/empresa/guardias/ge-1`, () => {
        intentoPatch += 1
        return HttpResponse.json({
          ...fichaInicial,
          puesto: 'Jefa de caseta',
          fraccionamientosPendientes: intentoPatch === 1 ? ['f-1'] : [],
        })
      }),
      http.post(`${baseUrl}/empresa/guardias/ge-1/baja`, () => {
        intentoBaja += 1
        return HttpResponse.json({
          ...fichaInicial,
          estado: intentoBaja === 1 ? 'baja_incompleta' : 'dado_de_baja',
          fraccionamientosPendientes: intentoBaja === 1 ? ['f-1'] : [],
        })
      }),
      http.post(`${baseUrl}/empresa/guardias/ge-1/asignaciones/asig-vig/fin`, () => {
        finLlamado = true
        return new HttpResponse(null, { status: 204 })
      }),
    )

    const user = userEvent.setup()
    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: 'Ver ficha' }))
    expect(
      await screen.findByText('Capture de nuevo la CURP de este guardia para completar su ficha.'),
    ).toBeInTheDocument()
    expect(screen.getByText('Vigentes')).toBeInTheDocument()
    expect(screen.getByText('Futuras')).toBeInTheDocument()
    expect(screen.getByText('Terminadas')).toBeInTheDocument()
    expect(screen.getByText('Vencimiento')).toBeInTheDocument()
    expect(llamoCurp).toBe(false)

    // Terminar asignación.
    await user.click(screen.getAllByRole('button', { name: 'Terminar asignación' })[0]!)
    const dialogoFin = await screen.findByRole('dialog')
    await user.type(within(dialogoFin).getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(within(dialogoFin).getByRole('button', { name: 'Terminar asignación' }))
    await waitFor(() => expect(finLlamado).toBe(true))

    // Editar datos con respuesta incompleta y repetir la misma acción.
    await user.click(await screen.findByRole('button', { name: 'Editar datos' }))
    const dialogoEditar = await screen.findByRole('dialog')
    await user.clear(within(dialogoEditar).getByLabelText(/Puesto/i))
    await user.type(within(dialogoEditar).getByLabelText(/Puesto/i), 'Jefa de caseta')
    await user.type(within(dialogoEditar).getByLabelText(/Código de su autenticador/i), '111111')
    await user.click(within(dialogoEditar).getByRole('button', { name: 'Guardar cambios' }))

    expect(await within(dialogoEditar).findByText('El cambio quedó incompleto')).toBeInTheDocument()
    expect(within(dialogoEditar).getByText(/Bosques del Valle/)).toBeInTheDocument()
    await user.type(within(dialogoEditar).getByLabelText(/Código de su autenticador/i), '222222')
    await user.click(within(dialogoEditar).getByRole('button', { name: 'Repetir cambio' }))
    await waitFor(() => expect(intentoPatch).toBe(2))

    // Dar de baja con respuesta incompleta y repetir baja.
    await user.click(await screen.findByRole('button', { name: 'Dar de baja' }))
    const dialogoBaja = await screen.findByRole('dialog')
    await user.type(within(dialogoBaja).getByLabelText(/Código de su autenticador/i), '333333')
    await user.click(within(dialogoBaja).getByRole('button', { name: 'Dar de baja' }))

    expect(await within(dialogoBaja).findByText('La baja quedó incompleta')).toBeInTheDocument()
    expect(within(dialogoBaja).getByText(/Bosques del Valle/)).toBeInTheDocument()
    await user.type(within(dialogoBaja).getByLabelText(/Código de su autenticador/i), '444444')
    await user.click(within(dialogoBaja).getByRole('button', { name: 'Repetir baja' }))
    await waitFor(() => expect(intentoBaja).toBe(2))
  })

  it('muestra retiros en su pestaña, abre ficha del guardia y oculta Nuevo guardia fuera de plantilla', async () => {
    mockFraccionamiento()
    server.use(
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
    renderizar(['coordinacion_guardias'], '/guardias?seccion=retiros')

    expect(await screen.findByText('Bosques del Valle')).toBeInTheDocument()
    expect(screen.getByText('Conducta')).toBeInTheDocument()
    expect(screen.getByText('Incidente reportado en caseta.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nuevo guardia/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Ver ficha' }))
    expect(await screen.findByText('Pedro López')).toBeInTheDocument()
    expect(screen.getByText('Dado de baja')).toBeInTheDocument()
    expect(screen.getByText('En plantilla')).toBeInTheDocument()
  })

  it('redirige con replace si la página de retiros está fuera de rango conservando la pestaña', async () => {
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

    const { router, history } = renderizar(['direccion'], '/guardias?seccion=retiros&pagina=99')

    expect(await screen.findByText('Motivo final.')).toBeInTheDocument()
    expect(screen.queryByText('f-desconocido')).not.toBeInTheDocument()
    expect(router.state.location.search).toEqual({ seccion: 'retiros', pagina: 2 })
    expect(history.length).toBe(1)
  })

  it('muestra cobertura semanal para dirección con nombres de caseta, medianoche a 24:00 y navegación de semana', async () => {
    mockFraccionamiento()
    const consultas: string[] = []
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`, () =>
        HttpResponse.json({
          casetas: [
            {
              id: 'c-1',
              nombre: 'Caseta Norte',
              tipoRed: 'ethernet',
              carriles: [],
              controladores: [],
              tablets: [],
            },
          ],
        }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/cobertura`, ({ request }) => {
        consultas.push(request.url)
        return HttpResponse.json({
          zonaHoraria: 'America/Tijuana',
          dias: [
            {
              casetaId: 'c-1',
              fecha: '2026-12-17',
              huecos: [
                {
                  desde: '2026-12-18T03:00:00Z',
                  hasta: '2026-12-18T08:00:00Z',
                },
              ],
            },
            {
              casetaId: 'c-1',
              fecha: '2026-12-18',
              huecos: [],
            },
            {
              casetaId: 'c-oculta',
              fecha: '2026-12-17',
              huecos: [],
            },
          ],
        })
      }),
    )

    const user = userEvent.setup()
    const { router } = renderizar(['direccion'], '/guardias?seccion=cobertura')

    expect(await screen.findByText('Elija un fraccionamiento')).toBeInTheDocument()
    expect(consultas).toHaveLength(0)

    await waitFor(() => expect(screen.getByLabelText('Fraccionamiento')).not.toBeDisabled())
    await elegirOpcion(user, screen.getByLabelText('Fraccionamiento'), 'Bosques del Valle')
    await user.clear(screen.getByLabelText('Inicio de semana'))
    await user.type(screen.getByLabelText('Inicio de semana'), '2026-12-17')
    await waitFor(() =>
      expect(router.state.location.search).toEqual({
        seccion: 'cobertura',
        fraccionamientoId: 'f-1',
        desde: '2026-12-17',
      }),
    )

    expect(await screen.findByText('Caseta Norte')).toBeInTheDocument()
    expect(screen.getByText('19:00 – 24:00')).toBeInTheDocument()
    expect(screen.getAllByText('Cubierto').length).toBeGreaterThanOrEqual(2)
    expect(
      screen.getByText('Las horas se muestran en la zona horaria del fraccionamiento (America/Tijuana).'),
    ).toBeInTheDocument()
    expect(consultas.some((url) => url.includes('desde=2026-12-17&hasta=2026-12-23'))).toBe(true)
  })
})
