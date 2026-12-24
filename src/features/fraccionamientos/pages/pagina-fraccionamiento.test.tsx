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
import { z } from 'zod'

import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'
import type { Papel, Sesion } from '@/entities/sesion/types'
import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'

import { PaginaFraccionamiento } from './pagina-fraccionamiento'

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

function renderizar(papeles: Papel[], rutaInicial = '/fraccionamientos/f-1') {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles))

  const rootRoute = createRootRoute()
  const privadoRoute = createRoute({ getParentRoute: () => rootRoute, id: '_privado' })
  const rutaLista = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/fraccionamientos',
    component: () => <div>Lista</div>,
  })
  const rutaBaseDetalle = createRoute({
    getParentRoute: () => privadoRoute,
    path: '/fraccionamientos/$fraccionamientoId',
    validateSearch: z.object({
      seccion: z.enum(['datos', 'instalacion', 'equipo', 'guardias']).optional().catch(undefined),
      pagina: z.coerce.number().int().min(1).optional().catch(undefined),
    }),
    component: PaginaFraccionamiento,
  })
  const rutaDetalle = rutaBaseDetalle.update({
    id: '/fraccionamientos_/$fraccionamientoId',
  } as unknown as Parameters<typeof rutaBaseDetalle.update>[0])
  const history = createMemoryHistory({ initialEntries: [rutaInicial] })
  const router = createRouter({
    routeTree: rootRoute.addChildren([privadoRoute.addChildren([rutaLista, rutaDetalle])]),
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

function crearFicha({ estaActivo = true }: { estaActivo?: boolean } = {}) {
  return {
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
      estaActivo,
      creadoEn: '2026-10-01T15:00:00Z',
      actualizadoEn: '2026-10-01T15:00:00Z',
      tienePerimetro: true,
    },
    cliente: null,
    administradores: [],
  }
}

describe('PaginaFraccionamiento', () => {
  it('muestra sin permiso a un papel no autorizado sin pedir la ficha', async () => {
    let llamadas = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => {
        llamadas += 1
        return HttpResponse.json(crearFicha())
      }),
    )

    renderizar(['cobranza'])

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(llamadas).toBe(0)
  })

  it('muestra cabecera con nombre, estado y enlace para volver a fraccionamientos', async () => {
    server.use(http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => HttpResponse.json(crearFicha())))

    renderizar(['direccion'])

    expect(await screen.findByRole('heading', { name: 'Bosques del Valle' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: /Volver a fraccionamientos/i })).toHaveAttribute(
      'href',
      '/fraccionamientos',
    )
    expect(screen.getByRole('tab', { name: 'Datos' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Instalación' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Equipo' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Guardias' })).toBeInTheDocument()
  })

  it('muestra estado no encontrado ante 404 de la ficha y permite reintentar ante fallo', async () => {
    let intento = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => {
        intento += 1
        if (intento === 1) return problemHttpResponse(500, 'error-interno')
        return problemHttpResponse(404, 'no-encontrado')
      }),
    )
    const user = userEvent.setup()

    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: /Reintentar/i }))
    expect(await screen.findByText('No se encontró')).toBeInTheDocument()
  })

  it('oculta pestañas según papel y no pide casetas si soporte abre ?seccion=instalacion', async () => {
    let llamadasCasetas = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => HttpResponse.json(crearFicha())),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`, () => {
        llamadasCasetas += 1
        return HttpResponse.json({ casetas: [] })
      }),
    )

    renderizar(['soporte'], '/fraccionamientos/f-1?seccion=instalacion')

    expect(await screen.findByText('No tiene permiso para ver esta sección')).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Instalación' })).not.toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Guardias' })).toBeInTheDocument()
    expect(llamadasCasetas).toBe(0)
  })

  it('oculta Guardias y baja del fraccionamiento a técnico y acciones de administrador a soporte', async () => {
    server.use(http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => HttpResponse.json(crearFicha())))

    const vistaTecnico = renderizar(['tecnico'])
    expect(await screen.findByText('America/Mexico_City')).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'Instalación' })).toBeInTheDocument()
    expect(screen.queryByRole('tab', { name: 'Guardias' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Dar de baja fraccionamiento/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Agregar administrador/i })).not.toBeInTheDocument()
    vistaTecnico.unmount()

    renderizar(['soporte'])
    expect(await screen.findByText('America/Mexico_City')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Agregar administrador/i })).not.toBeInTheDocument()
  })

  it('mantiene abierto el diálogo ante codigo-invalido, vacía el código y avisa si correoEnviado es falso', async () => {
    const avisoSpy = vi.spyOn(toast, 'warning')
    let intentos = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => HttpResponse.json(crearFicha())),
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

  it('muestra aviso al dar de baja al último administrador y enfoca teléfono ante 422', async () => {
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () =>
        HttpResponse.json({
          ...crearFicha(),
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
    const vista = renderizar(['direccion'])

    expect(await screen.findByText('Mario Soto')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Agregar administrador/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Dar de baja' }))
    expect(await screen.findByText(/último administrador vigente/i)).toBeInTheDocument()
    vista.unmount()

    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => HttpResponse.json(crearFicha())),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/administradores`, () =>
        problemHttpResponse(422, 'validacion', {
          errores: [{ campo: 'telefono', mensaje: 'El teléfono no es válido.' }],
        }),
      ),
    )
    renderizar(['operacion'])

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

  it('da de baja atendiendo baja-sin-cerrar-sesiones y reactiva el fraccionamiento', async () => {
    let estaActivo = true
    let intentosBaja = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () =>
        HttpResponse.json(crearFicha({ estaActivo })),
      ),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/baja`, () => {
        intentosBaja += 1
        estaActivo = false
        if (intentosBaja === 1) {
          return problemHttpResponse(500, 'baja-sin-cerrar-sesiones', {
            detail:
              'El fraccionamiento quedó dado de baja, pero no se pudieron cerrar todas las sesiones de su administración: hay que repetir la baja para terminar.',
          })
        }
        return new HttpResponse(null, { status: 204 })
      }),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/reactivacion`, () => {
        estaActivo = true
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const user = userEvent.setup()
    renderizar(['direccion'])

    await user.click(await screen.findByRole('button', { name: 'Dar de baja fraccionamiento' }))
    expect(screen.getByText(/residentes, la caseta, las tablets.*siguen operando/i)).toBeInTheDocument()

    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '111222')
    await user.click(screen.getByRole('button', { name: 'Dar de baja' }))

    expect(
      await screen.findByText(
        /El fraccionamiento quedó dado de baja, pero no se pudieron cerrar todas las sesiones/i,
      ),
    ).toBeInTheDocument()
    expect(campoCodigo).toHaveValue('')
    await waitFor(() => expect(screen.getAllByText('Dado de baja').length).toBeGreaterThan(0))

    await user.type(campoCodigo, '333444')
    await user.click(screen.getByRole('button', { name: 'Repetir baja' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    await user.click(await screen.findByRole('button', { name: 'Reactivar fraccionamiento' }))
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '555666')
    await user.click(screen.getByRole('button', { name: 'Reactivar fraccionamiento' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(await screen.findByRole('button', { name: 'Dar de baja fraccionamiento' })).toBeInTheDocument()
  })

  it('muestra instalación vacía, da de alta caseta, controlador, carril y lector, y oculta acciones si está dado de baja', async () => {
    const casetasEstado: {
      id: string
      nombre: string
      tipoRed: 'ethernet' | 'wifi' | '4g'
      carriles: {
        id: string
        nombre: string
        tipo: 'vehicular' | 'peatonal'
        sentido: 'entrada' | 'salida'
        controladorId: string | null
        numeroRelevador: number | null
        lectorTag: { id: string; carrilId: string; numeroSerie: string; modelo: string } | null
      }[]
      controladores: { id: string; numeroSerie: string; modelo: string; tieneCertificado: boolean }[]
      tablets: {
        id: string
        nombre: string
        estaActivada: boolean
        estaRegistrada: boolean
        creadoEn: string
      }[]
    }[] = []

    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => HttpResponse.json(crearFicha())),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`, () =>
        HttpResponse.json({ casetas: casetasEstado }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/equipos`, () =>
        HttpResponse.json({
          equipos: [
            {
              id: 'eq-ctrl-1',
              tipo: 'controlador',
              modelo: 'ZK-C3',
              numeroSerie: 'CTRL-101',
              modalidad: 'renta',
              estado: 'asignado',
              fechaDeEntrega: '2026-12-01',
              estaPorRecuperar: false,
            },
            {
              id: 'eq-lec-1',
              tipo: 'lector_tags',
              modelo: 'UHF-20',
              numeroSerie: 'TAG-202',
              modalidad: 'renta',
              estado: 'asignado',
              fechaDeEntrega: '2026-12-01',
              estaPorRecuperar: false,
            },
          ],
          pagina: 1,
          porPagina: 50,
          total: 2,
        }),
      ),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`, async ({ request }) => {
        const body = (await request.json()) as { nombre: string; tipoRed: 'ethernet' | 'wifi' | '4g' }
        casetasEstado.push({
          id: 'cas-1',
          nombre: body.nombre,
          tipoRed: body.tipoRed,
          carriles: [],
          controladores: [],
          tablets: [],
        })
        return HttpResponse.json({ id: 'cas-1', nombre: body.nombre, tipoRed: body.tipoRed }, { status: 201 })
      }),
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/casetas/cas-1/controladores`,
        async ({ request }) => {
          const body = (await request.json()) as { modelo: string }
          const nuevo = {
            id: 'ctl-1',
            numeroSerie: 'CTRL-101',
            modelo: body.modelo,
            tieneCertificado: false,
          }
          casetasEstado[0]!.controladores.push(nuevo)
          return HttpResponse.json(nuevo, { status: 201 })
        },
      ),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/casetas/cas-1/carriles`, async ({ request }) => {
        const body = (await request.json()) as {
          nombre: string
          tipo: 'vehicular' | 'peatonal'
          sentido: 'entrada' | 'salida'
          controladorId?: string
          numeroRelevador?: number
        }
        const nuevo = {
          id: 'car-1',
          nombre: body.nombre,
          tipo: body.tipo,
          sentido: body.sentido,
          controladorId: body.controladorId ?? null,
          numeroRelevador: body.numeroRelevador ?? null,
          lectorTag: null,
        }
        casetasEstado[0]!.carriles.push(nuevo)
        return HttpResponse.json(nuevo, { status: 201 })
      }),
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/carriles/car-1/lectores-tags`,
        async ({ request }) => {
          const body = (await request.json()) as { modelo: string }
          const lector = { id: 'lec-1', carrilId: 'car-1', numeroSerie: 'TAG-202', modelo: body.modelo }
          casetasEstado[0]!.carriles[0]!.lectorTag = lector
          return HttpResponse.json(lector, { status: 201 })
        },
      ),
    )

    const user = userEvent.setup()
    const vista = renderizar(['tecnico'], '/fraccionamientos/f-1?seccion=instalacion')

    expect(await screen.findByText('Sin casetas registradas')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Nueva caseta' }))
    await user.type(screen.getByLabelText(/Nombre de la caseta/i), 'Caseta Principal')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Agregar caseta' }))

    expect(await screen.findByText('Caseta Principal')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Agregar controlador' }))
    await user.selectOptions(await screen.findByLabelText(/Controlador asignado/i), 'eq-ctrl-1')
    expect(screen.getByLabelText(/^Modelo/i)).toHaveValue('ZK-C3')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Agregar controlador' }))

    expect(await screen.findByText('CTRL-101')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Agregar carril' }))
    await user.type(screen.getByLabelText(/Nombre del carril/i), 'Acceso Norte')
    await user.selectOptions(screen.getByLabelText(/Controlador de la pluma/i), 'ctl-1')
    await user.type(screen.getByLabelText(/Número de relevador/i), '1')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Agregar carril' }))

    expect(await screen.findByText('Acceso Norte')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Agregar lector' }))
    await user.selectOptions(await screen.findByLabelText(/Lector asignado/i), 'eq-lec-1')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Agregar lector' }))

    expect(await screen.findByText('Lector UHF-20 (TAG-202)')).toBeInTheDocument()
    vista.unmount()

    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () =>
        HttpResponse.json(crearFicha({ estaActivo: false })),
      ),
    )
    renderizar(['tecnico'], '/fraccionamientos/f-1?seccion=instalacion')
    expect(await screen.findByText(/Este fraccionamiento está dado de baja/i)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Nueva caseta/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Vincular tablet/i })).not.toBeInTheDocument()
  })

  it('vincula tablet con QR, texto copiable y cuenta regresiva y borra el código al cerrar', async () => {
    let peticiones = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => HttpResponse.json(crearFicha())),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`, () =>
        HttpResponse.json({
          casetas: [
            {
              id: 'cas-1',
              nombre: 'Caseta Norte',
              tipoRed: 'ethernet',
              carriles: [],
              controladores: [],
              tablets: [],
            },
          ],
        }),
      ),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/tablets/codigo-vinculacion`, () => {
        peticiones += 1
        return HttpResponse.json({
          codigo: `TAB-COD-${peticiones}`,
          expiraEn: new Date(Date.now() + 10 * 60_000).toISOString(),
        })
      }),
    )

    const user = userEvent.setup()
    const { router } = renderizar(['tecnico'], '/fraccionamientos/f-1?seccion=instalacion')

    await user.click(await screen.findByRole('button', { name: 'Vincular tablet' }))
    await user.type(screen.getByLabelText(/Nombre de la tablet/i), 'Tablet 1')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Solicitar código' }))

    expect(await screen.findByRole('img', { name: 'Código QR para vincular la tablet' })).toBeInTheDocument()
    expect(screen.getByText('TAB-COD-1')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Copiar código de vinculación/i })).toBeInTheDocument()
    expect(screen.getByText(/Vence en (?:09:\d\d|10:00)/)).toBeInTheDocument()
    expect(router.state.location.search).toEqual({ seccion: 'instalacion' })

    await user.click(screen.getByRole('button', { name: 'Solicitar otro código' }))
    expect(screen.getByLabelText(/Nombre de la tablet/i)).toHaveValue('Tablet 1')
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '654321')
    await user.click(screen.getByRole('button', { name: 'Solicitar código' }))
    expect(await screen.findByText('TAB-COD-2')).toBeInTheDocument()

    await user.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: 'Cerrar' })[0]!)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    await user.click(screen.getByRole('button', { name: 'Vincular tablet' }))
    expect(screen.queryByText('TAB-COD-2')).not.toBeInTheDocument()
    expect(screen.getByLabelText(/Nombre de la tablet/i)).toHaveValue('')
  })

  it('vincula controlador, confirma huella y retira certificado en orden de reemplazo con varios equipos nuevos', async () => {
    let tieneCertificado = false
    let cuerpoRetiro: unknown
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () => HttpResponse.json(crearFicha())),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`, () =>
        HttpResponse.json({
          casetas: [
            {
              id: 'cas-1',
              nombre: 'Caseta Norte',
              tipoRed: 'ethernet',
              carriles: [],
              controladores: [
                {
                  id: 'ctl-1',
                  numeroSerie: 'CTRL-001',
                  modelo: 'ZK-C3',
                  tieneCertificado,
                },
              ],
              tablets: [],
            },
          ],
        }),
      ),
      http.post(`${baseUrl}/empresa/fraccionamientos/f-1/controladores/ctl-1/codigo-vinculacion`, () =>
        HttpResponse.json({
          codigo: 'CTL-VINC-99',
          venceEn: new Date(Date.now() + 10 * 60_000).toISOString(),
        }),
      ),
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/controladores/ctl-1/certificado/confirmacion`,
        async ({ request }) => {
          const body = (await request.json()) as { huella: string }
          if (body.huella === '0000000000000000') {
            return problemHttpResponse(422, 'validacion', {
              errores: [{ campo: 'huella', mensaje: 'La huella no coincide con el controlador.' }],
            })
          }
          tieneCertificado = true
          return HttpResponse.json({
            id: 'ctl-1',
            casetaId: 'cas-1',
            certificadoVenceEn: '2027-12-23T12:00:00Z',
          })
        },
      ),
      http.get(`${baseUrl}/empresa/ordenes-servicio`, () =>
        HttpResponse.json({
          ordenes: [
            {
              id: 'ord-rep',
              fraccionamientoId: 'f-1',
              tipo: 'reemplazo',
              casetaId: 'cas-1',
              equipos: ['eq-old', 'eq-new-1', 'eq-new-2'],
              equiposNuevos: ['eq-new-1', 'eq-new-2'],
              reporteEquipoId: null,
              tecnicoId: 'tec-1',
              estado: 'abierta',
              abiertaEn: '2026-12-22T10:00:00Z',
              cerradaEn: null,
              canceladaEn: null,
              motivoCancelacion: null,
            },
          ],
          pagina: 1,
          porPagina: 50,
          total: 1,
        }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/equipos`, () =>
        HttpResponse.json({
          equipos: [
            {
              id: 'eq-new-1',
              tipo: 'controlador',
              modelo: 'ZK-C3',
              numeroSerie: 'CTRL-NEW-1',
              modalidad: 'renta',
              estado: 'asignado',
              fechaDeEntrega: '2026-12-20',
              estaPorRecuperar: false,
            },
            {
              id: 'eq-new-2',
              tipo: 'controlador',
              modelo: 'ZK-C3',
              numeroSerie: 'CTRL-NEW-2',
              modalidad: 'renta',
              estado: 'asignado',
              fechaDeEntrega: '2026-12-20',
              estaPorRecuperar: false,
            },
          ],
          pagina: 1,
          porPagina: 50,
          total: 2,
        }),
      ),
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/controladores/ctl-1/certificado/retiro`,
        async ({ request }) => {
          cuerpoRetiro = await request.json()
          tieneCertificado = false
          return new HttpResponse(null, { status: 204 })
        },
      ),
    )

    const user = userEvent.setup()
    renderizar(['tecnico'], '/fraccionamientos/f-1?seccion=instalacion')

    await user.click(await screen.findByRole('button', { name: 'Código de vinculación' }))
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '123456')
    await user.click(screen.getByRole('button', { name: 'Solicitar código' }))

    expect(await screen.findByText('CTL-VINC-99')).toBeInTheDocument()
    await user.click(within(screen.getByRole('dialog')).getAllByRole('button', { name: 'Cerrar' })[0]!)

    await user.click(screen.getByRole('button', { name: 'Confirmar vinculación' }))
    const campoHuella = screen.getByLabelText(/Huella del certificado/i)
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoHuella, '0000000000000000')
    await user.type(campoCodigo, '123456')
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirmar vinculación' }),
    )

    expect(await screen.findByText('La huella no coincide con el controlador.')).toBeInTheDocument()
    await waitFor(() => expect(campoHuella).toHaveFocus())
    expect(campoCodigo).toHaveValue('')

    await user.clear(campoHuella)
    await user.type(campoHuella, 'A1B2 C3D4 E5F6 0718')
    await user.type(campoCodigo, '123456')
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Confirmar vinculación' }),
    )

    expect(await screen.findByText('Conectado')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Retirar certificado' }))
    await user.selectOptions(await screen.findByLabelText(/Orden de servicio/i), 'ord-rep')
    await user.selectOptions(
      await screen.findByLabelText(/Controlador nuevo que reemplaza al actual/i),
      'eq-new-2',
    )
    await user.type(screen.getByLabelText(/Código de su autenticador/i), '654321')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Retirar certificado' }))

    await waitFor(() =>
      expect(cuerpoRetiro).toEqual({
        codigo: '654321',
        ordenServicioId: 'ord-rep',
        equipoNuevoId: 'eq-new-2',
      }),
    )
    expect(await screen.findByText('Sin certificado')).toBeInTheDocument()
  })

  it('lista equipos paginados con Por recuperar, corrige página fuera de rango y desconecta tablet eligiendo tabletId', async () => {
    const cuerposDesconexion: unknown[] = []
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1`, () =>
        HttpResponse.json(crearFicha({ estaActivo: false })),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/equipos`, ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? '1')
        if (pagina === 2) {
          return HttpResponse.json({
            equipos: [
              {
                id: 'eq-tab-1',
                tipo: 'tablet',
                modelo: 'Galaxy Tab A9',
                numeroSerie: 'TAB-500',
                modalidad: 'renta',
                estado: 'instalado',
                fechaDeEntrega: '2026-12-17',
                estaPorRecuperar: true,
              },
            ],
            pagina: 2,
            porPagina: 20,
            total: 21,
          })
        }
        return HttpResponse.json({ equipos: [], pagina, porPagina: 20, total: 21 })
      }),
      http.get(`${baseUrl}/empresa/fraccionamientos/f-1/casetas`, () =>
        HttpResponse.json({
          casetas: [
            {
              id: 'cas-1',
              nombre: 'Caseta Norte',
              tipoRed: 'ethernet',
              carriles: [],
              controladores: [],
              tablets: [
                {
                  id: 'tab-no-reg',
                  nombre: 'Tablet Guardia',
                  estaActivada: true,
                  estaRegistrada: false,
                  creadoEn: '2026-12-18T10:00:00Z',
                },
              ],
            },
          ],
        }),
      ),
      http.post(
        `${baseUrl}/empresa/fraccionamientos/f-1/equipos/eq-tab-1/desconexion`,
        async ({ request }) => {
          const body = (await request.json()) as { tabletId?: string }
          cuerposDesconexion.push(body)
          if (!body.tabletId) {
            return problemHttpResponse(409, 'conflicto', {
              errores: [{ campo: 'tabletId', mensaje: 'Elija la tablet de la caseta que corresponde.' }],
            })
          }
          return new HttpResponse(null, { status: 204 })
        },
      ),
    )

    const user = userEvent.setup()
    const { router, history } = renderizar(['tecnico'], '/fraccionamientos/f-1?seccion=equipo&pagina=99')

    expect(await screen.findByText('Por recuperar')).toBeInTheDocument()
    expect(screen.getByText('17 dic 2026')).toBeInTheDocument()
    expect(router.state.location.search).toEqual({ seccion: 'equipo', pagina: 2 })
    expect(history.length).toBe(1)

    await user.click(screen.getByRole('button', { name: 'Desconectar' }))
    const campoCodigo = screen.getByLabelText(/Código de su autenticador/i)
    await user.type(campoCodigo, '123456')
    await user.click(screen.getByRole('button', { name: 'Desconectar equipo' }))

    expect(await screen.findByText('Elija la tablet de la caseta que corresponde.')).toBeInTheDocument()
    const selectorTablet = await screen.findByLabelText(/Tablet de la caseta a desconectar/i)
    await waitFor(() => expect(selectorTablet).toHaveFocus())
    expect(campoCodigo).toHaveValue('')

    await user.selectOptions(selectorTablet, 'tab-no-reg')
    await user.type(campoCodigo, '654321')
    await user.click(screen.getByRole('button', { name: 'Desconectar equipo' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(cuerposDesconexion).toEqual([{ codigo: '123456' }, { codigo: '654321', tabletId: 'tab-no-reg' }])
  })
})
