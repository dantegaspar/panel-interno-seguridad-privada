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

import type { Equipo } from '@/entities/equipo/types'
import type { CentinelaInstalado } from '@/entities/instalacion/types'
import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'
import { elegirOpcion } from '@/testing/select'

import { SeccionCentinelas } from './seccion-centinelas'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

const FRACC_ID = '11111111-1111-4111-8111-111111111111'
const OTRO_FRACC_ID = '99999999-9999-4999-8999-999999999999'

function crearEquipoCentinela(cambios: Partial<Equipo> & Pick<Equipo, 'id' | 'numeroSerie'>): Equipo {
  return {
    tipo: 'centinela',
    modelo: 'Ranger X2',
    costoEnCentavos: 12000000,
    estado: 'asignado',
    asignacion: {
      fraccionamientoId: FRACC_ID,
      modalidad: 'renta',
      fecha: '2026-12-01',
      referenciaActa: 'ACTA-1',
    },
    finGarantia: null,
    creadoEn: '2026-12-01T10:00:00Z',
    ...cambios,
  }
}

function renderSeccion({ fraccionamientoActivo = true, puedeVer = true } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const rootRoute = createRootRoute()
  const rutaSeccion = createRoute({
    getParentRoute: () => rootRoute,
    path: '/',
    component: () => (
      <SeccionCentinelas
        fraccionamientoId={FRACC_ID}
        fraccionamientoActivo={fraccionamientoActivo}
        puedeVer={puedeVer}
      />
    ),
  })
  const rutaInventario = createRoute({
    getParentRoute: () => rootRoute,
    path: '/inventario',
    component: () => <div>Pantalla de Inventario</div>,
  })
  const history = createMemoryHistory({ initialEntries: ['/'] })
  const router = createRouter({
    routeTree: rootRoute.addChildren([rutaSeccion, rutaInventario]),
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

describe('SeccionCentinelas', () => {
  it('no consulta ni muestra controles cuando el papel no tiene permiso', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/centinelas`, () => {
        llamadas += 1
        return HttpResponse.json({ centinelas: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )

    renderSeccion({ puedeVer: false })

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('muestra error con reintento y estado vacío con botón solo si el fraccionamiento está activo', async () => {
    let intento = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/centinelas`, () => {
        intento += 1
        if (intento === 1) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({ centinelas: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )
    const user = userEvent.setup()

    const vistaInactiva = renderSeccion({ fraccionamientoActivo: false })
    await user.click(await screen.findByRole('button', { name: /Reintentar/i }))
    expect(await screen.findByText('Sin Centinelas registrados')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Agregar Centinela/i })).not.toBeInTheDocument()
    vistaInactiva.unmount()

    renderSeccion({ fraccionamientoActivo: true })
    expect(await screen.findByRole('button', { name: /Agregar Centinela/i })).toBeInTheDocument()
  })

  it('lista todos los estados, equipo nulo y fecha; en un fraccionamiento dado de baja solo deja dar de baja', async () => {
    const centinelas: CentinelaInstalado[] = [
      {
        id: 'cen-1',
        nombre: 'Centinela Norte',
        estado: 'fuera_de_servicio',
        estadoCambiadoEn: '2026-12-20T14:00:00Z',
        equipo: { id: 'eq-1', modelo: 'Ranger X1', numeroSerie: 'CEN-001' },
      },
      {
        id: 'cen-2',
        nombre: 'Centinela Sur',
        estado: 'disponible',
        estadoCambiadoEn: '2026-12-21T14:00:00Z',
        equipo: null,
      },
      {
        id: 'cen-3',
        nombre: 'Centinela Este',
        estado: 'en_rondin',
        estadoCambiadoEn: '2026-12-22T14:00:00Z',
        equipo: { id: 'eq-3', modelo: 'Ranger X2', numeroSerie: 'CEN-003' },
      },
      {
        id: 'cen-4',
        nombre: 'Centinela Oeste',
        estado: 'en_revision',
        estadoCambiadoEn: '2026-12-23T14:00:00Z',
        equipo: { id: 'eq-4', modelo: 'Ranger X2', numeroSerie: 'CEN-004' },
      },
      {
        id: 'cen-5',
        nombre: 'Centinela Base',
        estado: 'cargando',
        estadoCambiadoEn: '2026-12-24T14:00:00Z',
        equipo: { id: 'eq-5', modelo: 'Ranger X3', numeroSerie: 'CEN-005' },
      },
    ]

    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/centinelas`, () =>
        HttpResponse.json({ centinelas, pagina: 1, porPagina: 20, total: 5 }),
      ),
    )

    renderSeccion({ fraccionamientoActivo: false })

    expect(await screen.findByText('Centinela Norte')).toBeInTheDocument()
    // En el teléfono, el estado y el equipo van debajo del nombre; en el escritorio tienen su columna.
    for (const texto of [
      'Fuera de servicio',
      'Disponible',
      'En rondín',
      'En revisión',
      'Cargando',
      'Sin equipo enlazado',
      'Ranger X1 · Serie CEN-001',
    ]) {
      expect(screen.getAllByText(texto)).toHaveLength(2)
    }
    expect(screen.queryByRole('button', { name: /Agregar Centinela/i })).not.toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /Dar de baja/i })).toHaveLength(5)
  })

  it('explica y lleva a Inventario cuando no hay equipos de tipo Centinela libres', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/centinelas`, () =>
        HttpResponse.json({
          centinelas: [
            {
              id: 'cen-1',
              nombre: 'Alfa',
              estado: 'disponible',
              estadoCambiadoEn: '2026-12-20T14:00:00Z',
              equipo: { id: 'eq-enlazado', modelo: 'Ranger X1', numeroSerie: 'CEN-001' },
            },
          ],
          pagina: 1,
          porPagina: 20,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/equipos`, () =>
        HttpResponse.json({
          equipos: [
            crearEquipoCentinela({ id: 'eq-enlazado', numeroSerie: 'CEN-001' }),
            crearEquipoCentinela({ id: 'eq-baja', numeroSerie: 'CEN-002', estado: 'en_reparacion' }),
            crearEquipoCentinela({
              id: 'eq-otro-fracc',
              numeroSerie: 'CEN-003',
              asignacion: {
                fraccionamientoId: OTRO_FRACC_ID,
                modalidad: 'renta',
                fecha: '2026-12-01',
                referenciaActa: 'ACTA-2',
              },
            }),
          ],
          pagina: 1,
          porPagina: 50,
          total: 3,
        }),
      ),
    )

    const user = userEvent.setup()
    const { router } = renderSeccion()

    await user.click(await screen.findByRole('button', { name: 'Agregar Centinela' }))
    const dialogo = await screen.findByRole('dialog')

    expect(
      await within(dialogo).findByText(
        /No hay equipos de tipo Centinela asignados a este fraccionamiento y libres para enlazar/i,
      ),
    ).toBeInTheDocument()
    // Sin equipos no hay nada que capturar: ni campos ni código, solo el camino para asignar uno.
    expect(within(dialogo).queryByLabelText(/Nombre del Centinela/i)).not.toBeInTheDocument()
    expect(within(dialogo).queryByRole('button', { name: 'Agregar Centinela' })).not.toBeInTheDocument()

    await user.click(within(dialogo).getByRole('link', { name: /Ir a Inventario/i }))
    expect(await screen.findByText('Pantalla de Inventario')).toBeInTheDocument()
    // Sin el fraccionamiento: los equipos que se pueden asignar siguen en almacén y no son de ninguno.
    expect(router.state.location.search).toEqual({ tipo: 'centinela' })
  })

  it('da de alta un Centinela vendido libre, evita doble envío, maneja errores y muestra el aviso tras el alta', async () => {
    const avisoSpy = vi.spyOn(toast, 'success')
    const centinelasEstado: CentinelaInstalado[] = []
    let enviosPost = 0
    let intento = 0

    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/centinelas`, () =>
        HttpResponse.json({
          centinelas: centinelasEstado,
          pagina: 1,
          porPagina: 20,
          total: centinelasEstado.length,
        }),
      ),
      http.get(`${baseUrl}/empresa/equipos`, ({ request }) => {
        const query = new URL(request.url).searchParams
        expect(query.get('tipo')).toBe('centinela')
        expect(query.get('fraccionamientoId')).toBe(FRACC_ID)
        expect(query.get('incluirVendidos')).toBe('true')
        return HttpResponse.json({
          equipos: [
            crearEquipoCentinela({
              id: 'eq-vendido',
              modelo: 'Ranger V',
              numeroSerie: 'CEN-VENDIDO',
              estado: 'vendido',
            }),
            crearEquipoCentinela({
              id: 'eq-en-almacen',
              modelo: 'Almacen',
              numeroSerie: 'CEN-ALM',
              estado: 'en_almacen',
              asignacion: null,
            }),
          ],
          pagina: 1,
          porPagina: 50,
          total: 2,
        })
      }),
      http.post(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/centinelas`, async ({ request }) => {
        intento += 1
        enviosPost += 1
        const body = (await request.json()) as { equipoId: string; nombre: string; codigo: string }
        if (intento === 1) {
          return problemHttpResponse(401, 'codigo-invalido', { detail: 'El código no es válido.' })
        }
        if (intento === 2) {
          return problemHttpResponse(409, 'conflicto', {
            errores: [{ campo: 'nombre', mensaje: 'Ya existe un Centinela vigente con ese nombre.' }],
          })
        }
        if (intento === 3) {
          return HttpResponse.error()
        }
        await new Promise((resolve) => setTimeout(resolve, 60))
        const creado: CentinelaInstalado = {
          id: 'cen-nuevo',
          nombre: body.nombre,
          estado: 'fuera_de_servicio',
          estadoCambiadoEn: '2026-12-29T18:00:00Z',
          equipo: { id: body.equipoId, modelo: 'Ranger V', numeroSerie: 'CEN-VENDIDO' },
        }
        centinelasEstado.push(creado)
        return HttpResponse.json(creado, { status: 201 })
      }),
    )

    const user = userEvent.setup()
    renderSeccion()

    await user.click(await screen.findByRole('button', { name: 'Agregar Centinela' }))
    const dialogo = await screen.findByRole('dialog')
    const selector = within(dialogo).getByLabelText(/Equipo del inventario/i)
    await waitFor(() => expect(selector).not.toBeDisabled())
    await elegirOpcion(user, selector, /Ranger V.*CEN-VENDIDO/i)

    const campoNombre = within(dialogo).getByLabelText(/Nombre del Centinela/i)
    const campoCodigo = within(dialogo).getByLabelText(/Código de su autenticador/i)
    await user.type(campoNombre, 'Beta 1')
    await user.type(campoCodigo, '000000')
    await user.click(within(dialogo).getByRole('button', { name: 'Agregar Centinela' }))

    expect(await within(dialogo).findByText('El código no es válido.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(campoCodigo).toHaveFocus())

    await user.type(campoCodigo, '123456')
    await user.click(within(dialogo).getByRole('button', { name: 'Agregar Centinela' }))
    expect(
      await within(dialogo).findByText('Ya existe un Centinela vigente con ese nombre.'),
    ).toBeInTheDocument()
    await waitFor(() => expect(campoNombre).toHaveFocus())

    await user.type(campoCodigo, '123456')
    await user.click(within(dialogo).getByRole('button', { name: 'Agregar Centinela' }))
    expect(await within(dialogo).findByRole('alert')).toBeInTheDocument()

    await user.type(campoCodigo, '123456')
    const botonEnviar = within(dialogo).getByRole('button', { name: 'Agregar Centinela' })
    await user.dblClick(botonEnviar)

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(enviosPost).toBe(4)
    expect(
      await screen.findByText(
        'Quedará fuera de servicio hasta que un guardia lo ponga disponible desde la tablet.',
      ),
    ).toBeInTheDocument()
    expect(await screen.findByText('Beta 1')).toBeInTheDocument()
    expect(avisoSpy).toHaveBeenCalledExactlyOnceWith('Centinela agregado: Beta 1')
    avisoSpy.mockRestore()
  })

  it('da de baja un Centinela con confirmación y código, maneja servicios pendientes y doble toque', async () => {
    const avisoSpy = vi.spyOn(toast, 'success')
    let centinelasEstado: CentinelaInstalado[] = [
      {
        id: 'cen-1',
        nombre: 'Centinela Alfa',
        estado: 'disponible',
        estadoCambiadoEn: '2026-12-20T14:00:00Z',
        equipo: { id: 'eq-1', modelo: 'Ranger X1', numeroSerie: 'CEN-001' },
      },
    ]
    let enviosBaja = 0

    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/centinelas`, () =>
        HttpResponse.json({
          centinelas: centinelasEstado,
          pagina: 1,
          porPagina: 20,
          total: centinelasEstado.length,
        }),
      ),
      http.post(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/centinelas/cen-1/baja`, async () => {
        enviosBaja += 1
        if (enviosBaja === 1) {
          return problemHttpResponse(409, 'conflicto', {
            detail: 'El Centinela tiene servicios sin terminar.',
          })
        }
        await new Promise((resolve) => setTimeout(resolve, 60))
        centinelasEstado = []
        return new HttpResponse(null, { status: 204 })
      }),
    )

    const user = userEvent.setup()
    renderSeccion()

    await user.click(await screen.findByRole('button', { name: 'Dar de baja Centinela Alfa' }))
    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).getByText('Dar de baja Centinela Alfa')).toBeInTheDocument()

    const campoCodigo = within(dialogo).getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '123456')
    await user.click(within(dialogo).getByRole('button', { name: 'Dar de baja' }))

    expect(await within(dialogo).findByText('El Centinela tiene servicios sin terminar.')).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')

    await user.type(campoCodigo, '654321')
    await user.dblClick(within(dialogo).getByRole('button', { name: 'Dar de baja' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(enviosBaja).toBe(2)
    expect(await screen.findByText('Sin Centinelas registrados')).toBeInTheDocument()
    expect(avisoSpy).toHaveBeenCalledWith('Centinela dado de baja: Centinela Alfa')
    avisoSpy.mockRestore()
  })

  it('si una baja deja vacía la última página se queda en la anterior, también cuando vuelve a haber más', async () => {
    let total = 21
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/centinelas`, ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? '1')
        const desde = (pagina - 1) * 20
        const centinelas = Array.from({ length: Math.max(0, Math.min(20, total - desde)) }, (_, indice) => ({
          id: `cen-${desde + indice + 1}`,
          nombre: `Centinela ${desde + indice + 1}`,
          estado: 'disponible',
          estadoCambiadoEn: '2026-12-20T14:00:00Z',
          equipo: null,
        }))
        return HttpResponse.json({ centinelas, pagina, porPagina: 20, total })
      }),
      http.post(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/centinelas/:id/baja`, ({ params }) => {
        total += params.id === 'cen-21' ? -1 : 1
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    renderSeccion()
    const darDeBaja = async (nombre: string) => {
      await user.click(await screen.findByRole('button', { name: `Dar de baja ${nombre}` }))
      const dialogo = await screen.findByRole('dialog')
      await user.type(within(dialogo).getByLabelText(/Código de su autenticador/i), '123456')
      await user.click(within(dialogo).getByRole('button', { name: 'Dar de baja' }))
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    }

    await user.click(await screen.findByRole('button', { name: /Siguiente/i }))
    await darDeBaja('Centinela 21')
    expect(await screen.findByText('Centinela 1')).toBeInTheDocument()

    // Esta respuesta vuelve a subir el total a 21, como si otra persona agregara uno.
    await darDeBaja('Centinela 1')
    await waitFor(() => expect(screen.getByRole('button', { name: /Siguiente/i })).toBeEnabled())
    expect(screen.getByText('Centinela 1')).toBeInTheDocument()
    expect(screen.queryByText('Centinela 21')).not.toBeInTheDocument()
  })
})
