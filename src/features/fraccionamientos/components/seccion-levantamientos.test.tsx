import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { toast } from 'sonner'
import { describe, expect, it, vi } from 'vitest'

import type { CasetaInstalada } from '@/entities/instalacion/types'
import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'
import { elegirOpcion } from '@/testing/select'

import { SeccionInstalacion } from './seccion-instalacion'
import { SeccionLevantamientos } from './seccion-levantamientos'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

const FRACC_ID = '11111111-1111-4111-8111-111111111111'
const CASETA_ID = '22222222-2222-4222-8222-222222222222'

const CASETAS_EJEMPLO: CasetaInstalada[] = [
  {
    id: CASETA_ID,
    nombre: 'Caseta Poniente',
    tipoRed: 'ethernet',
    carriles: [],
    controladores: [],
    tablets: [],
  },
]

function renderSeccion({
  fraccionamientoActivo = true,
  casetas = CASETAS_EJEMPLO,
}: { fraccionamientoActivo?: boolean; casetas?: CasetaInstalada[] } = {}) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <SeccionLevantamientos
        fraccionamientoId={FRACC_ID}
        fraccionamientoActivo={fraccionamientoActivo}
        casetas={casetas}
      />
    </QueryClientProvider>,
  )
}

describe('SeccionLevantamientos', () => {
  it('muestra error con reintento y estado vacío ocultando el botón si el fraccionamiento está dado de baja', async () => {
    let intento = 0
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/levantamientos`, () => {
        intento += 1
        if (intento === 1) return problemHttpResponse(500, 'error-interno')
        return HttpResponse.json({ levantamientos: [], pagina: 1, porPagina: 20, total: 0 })
      }),
    )
    const user = userEvent.setup()

    const vistaInactiva = renderSeccion({ fraccionamientoActivo: false })
    await user.click(await screen.findByRole('button', { name: /Reintentar/i }))
    expect(await screen.findByText('Sin levantamientos registrados')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Registrar levantamiento/i })).not.toBeInTheDocument()
    vistaInactiva.unmount()

    renderSeccion({ fraccionamientoActivo: true, casetas: [] })
    expect(await screen.findByRole('button', { name: /Registrar levantamiento/i })).toBeInTheDocument()
  })

  it('se ve dentro de la pestaña Instalación aunque no haya casetas', async () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    })
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/casetas`, () =>
        HttpResponse.json({ casetas: [] }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/centinelas`, () =>
        HttpResponse.json({ centinelas: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/levantamientos`, () =>
        HttpResponse.json({ levantamientos: [], pagina: 1, porPagina: 20, total: 0 }),
      ),
    )

    render(
      <QueryClientProvider client={queryClient}>
        <SeccionInstalacion fraccionamientoId={FRACC_ID} fraccionamientoActivo puedeVer />
      </QueryClientProvider>,
    )

    expect(await screen.findByText('Sin casetas registradas')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Levantamientos' })).toBeInTheDocument()
    expect(await screen.findByText('Sin levantamientos registrados')).toBeInTheDocument()
  })

  it('lista levantamientos con paginación local, muestra «Sin caseta» y oculta el botón si está dado de baja', async () => {
    const paginasPedidas: number[] = []
    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/levantamientos`, ({ request }) => {
        const pagina = Number(new URL(request.url).searchParams.get('pagina') ?? '1')
        paginasPedidas.push(pagina)
        if (pagina === 1) {
          return HttpResponse.json({
            levantamientos: [
              {
                id: 'lev-1',
                fraccionamientoId: FRACC_ID,
                casetaId: null,
                marcaPluma: 'FAAC',
                tipoRed: '4g',
                electricidad: '110V con tierra',
                distanciaLecturaMetros: 8.5,
                personalId: 'per-1',
                creadoEn: '2026-12-22T14:00:00Z',
              },
            ],
            pagina: 1,
            porPagina: 20,
            total: 21,
          })
        }
        return HttpResponse.json({
          levantamientos: [
            {
              id: 'lev-2',
              fraccionamientoId: FRACC_ID,
              casetaId: CASETA_ID,
              marcaPluma: 'Came',
              tipoRed: 'ethernet',
              electricidad: 'Toma regulada',
              distanciaLecturaMetros: 12,
              personalId: 'per-1',
              creadoEn: '2026-12-20T10:00:00Z',
            },
          ],
          pagina: 2,
          porPagina: 20,
          total: 21,
        })
      }),
    )

    const user = userEvent.setup()
    renderSeccion({ fraccionamientoActivo: false })

    expect(await screen.findByText('FAAC')).toBeInTheDocument()
    expect(screen.getByText('Sin caseta')).toBeInTheDocument()
    expect(screen.getByText('4G')).toBeInTheDocument()
    expect(screen.getByText('110V con tierra')).toBeInTheDocument()
    expect(screen.getByText('8.5 m')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Registrar levantamiento/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Página siguiente' }))
    expect(await screen.findByText('Came')).toBeInTheDocument()
    expect(screen.getByText('Caseta Poniente')).toBeInTheDocument()
    expect(screen.getByText('12 m')).toBeInTheDocument()
    expect(paginasPedidas).toEqual([1, 2])
  })

  it('registra levantamiento sin código, valida distancia con 1 decimal y muestra errores de campo del API', async () => {
    const avisoSpy = vi.spyOn(toast, 'success')
    let intentos = 0
    let cuerpoEnviado: unknown
    const estadoLista = { total: 0, elementos: [] as unknown[] }

    server.use(
      http.get(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/levantamientos`, () =>
        HttpResponse.json({
          levantamientos: estadoLista.elementos,
          pagina: 1,
          porPagina: 20,
          total: estadoLista.total,
        }),
      ),
      http.post(`${baseUrl}/empresa/fraccionamientos/${FRACC_ID}/levantamientos`, async ({ request }) => {
        intentos += 1
        cuerpoEnviado = await request.json()
        if (intentos === 1) {
          return problemHttpResponse(422, 'validacion', {
            errores: [{ campo: 'marcaPluma', mensaje: 'La marca no es válida.' }],
          })
        }
        const creado = {
          id: 'lev-nuevo',
          fraccionamientoId: FRACC_ID,
          casetaId: null,
          marcaPluma: 'BFT',
          tipoRed: 'wifi',
          electricidad: '120V con respaldo',
          distanciaLecturaMetros: 9.5,
          personalId: 'per-1',
          creadoEn: '2026-12-23T12:00:00Z',
        }
        estadoLista.total = 1
        estadoLista.elementos = [creado]
        return HttpResponse.json(creado, { status: 201 })
      }),
    )

    const user = userEvent.setup()
    renderSeccion({ fraccionamientoActivo: true })

    await user.click(await screen.findByRole('button', { name: /Registrar levantamiento/i }))
    const dialogo = await screen.findByRole('dialog')
    expect(within(dialogo).queryByLabelText(/Código de su autenticador/i)).not.toBeInTheDocument()

    const campoMarca = within(dialogo).getByLabelText(/Marca de la pluma/i)
    const campoDistancia = within(dialogo).getByLabelText(/Distancia de lectura/i)
    await user.type(campoMarca, 'BFT')
    await elegirOpcion(user, within(dialogo).getByLabelText(/Tipo de red/i), 'Wi-Fi')
    await user.type(within(dialogo).getByLabelText(/Electricidad/i), '120V con respaldo')
    await user.type(campoDistancia, '9.55')
    await user.click(within(dialogo).getByRole('button', { name: 'Registrar levantamiento' }))

    expect(
      await within(dialogo).findByText('Ingrese un número de 0.1 a 50 con un decimal como máximo.'),
    ).toBeInTheDocument()

    await user.clear(campoDistancia)
    await user.type(campoDistancia, '55')
    await user.click(within(dialogo).getByRole('button', { name: 'Registrar levantamiento' }))
    expect(
      await within(dialogo).findByText('La distancia debe estar entre 0.1 y 50 metros.'),
    ).toBeInTheDocument()

    await user.clear(campoDistancia)
    await user.type(campoDistancia, '9.5')
    await user.click(within(dialogo).getByRole('button', { name: 'Registrar levantamiento' }))

    expect(await within(dialogo).findByText('La marca no es válida.')).toBeInTheDocument()
    await waitFor(() => expect(campoMarca).toHaveFocus())

    await user.click(within(dialogo).getByRole('button', { name: 'Registrar levantamiento' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(cuerpoEnviado).toEqual({
      marcaPluma: 'BFT',
      tipoRed: 'wifi',
      electricidad: '120V con respaldo',
      distanciaLecturaMetros: 9.5,
    })
    expect(avisoSpy).toHaveBeenCalledWith('Levantamiento registrado')
    expect(await screen.findByText('BFT')).toBeInTheDocument()
    avisoSpy.mockRestore()
  })
})
