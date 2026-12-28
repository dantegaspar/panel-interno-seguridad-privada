import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'
import type { Papel, Sesion } from '@/entities/sesion/types'
import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'

import { EstadoAhora } from './estado-ahora'

const baseUrl = `${window.location.origin}/api/v1`
const server = createMswServer()

function sesionCon(papeles: Papel[]): Sesion {
  return {
    id: 'yo',
    nombre: 'Usuario Prueba',
    correo: 'prueba@islasgower.mx',
    papeles,
    expiraEn: '2026-12-28T22:00:00Z',
  }
}

function renderizar(papeles: Papel[]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  queryClient.setQueryData(sesionKeys.all, sesionCon(papeles))
  return render(
    <QueryClientProvider client={queryClient}>
      <EstadoAhora />
    </QueryClientProvider>,
  )
}

function fraccionamientoCon(id: string, controladores: number, tablets: number) {
  return {
    fraccionamientoId: id,
    nombreFraccionamiento: `Fraccionamiento ${id}`,
    controladoresSinLatido: Array.from({ length: controladores }, (_, indice) => ({
      controladorId: `${id}-c${indice}`,
      casetaId: `${id}-cas`,
      nombreCaseta: 'Principal',
      ultimoLatidoEn: null,
    })),
    certificadosPorVencer: [],
    lectoresConProblemas: [],
    tabletsSinSincronizar: Array.from({ length: tablets }, (_, indice) => ({
      tabletId: `${id}-t${indice}`,
      casetaId: `${id}-cas`,
      nombreCaseta: 'Principal',
      ultimaSincronizacionEn: null,
    })),
  }
}

/** La cifra cuya etiqueta es `etiqueta`: el bloque que la contiene. */
function cifra(etiqueta: string) {
  const elemento = screen.getByText(etiqueta).closest('div')
  if (!elemento) throw new Error(`No está la cifra ${etiqueta}`)
  return elemento
}

describe('EstadoAhora', () => {
  it('cuenta el equipo desconectado de todas las páginas del API y marca las demás cifras como de prueba', async () => {
    const paginasPedidas: string[] = []
    server.use(
      http.get(`${baseUrl}/empresa/estado-equipo`, ({ request }) => {
        const url = new URL(request.url)
        const pagina = url.searchParams.get('pagina') ?? ''
        paginasPedidas.push(`${pagina}/${url.searchParams.get('porPagina')}`)
        return HttpResponse.json({
          fraccionamientos:
            pagina === '1' ? [fraccionamientoCon('f1', 2, 0)] : [fraccionamientoCon('f2', 0, 1)],
          pagina: Number(pagina),
          porPagina: 50,
          total: 60,
        })
      }),
    )

    renderizar(['direccion'])

    const equipo = cifra('Equipo desconectado')
    expect(await within(equipo).findByText('3')).toBeInTheDocument()
    expect(
      within(equipo).getByText('Controladores sin latido: 2 · tablets sin sincronizar: 1'),
    ).toBeInTheDocument()
    expect(within(equipo).queryByRole('img', { name: 'Datos de prueba' })).not.toBeInTheDocument()
    expect(paginasPedidas).toEqual(['1/50', '2/50'])

    for (const etiqueta of ['Casetas sin guardia', 'Guardias en turno', 'Cobranza vencida']) {
      expect(within(cifra(etiqueta)).getByRole('img', { name: 'Datos de prueba' })).toBeInTheDocument()
    }
  })

  it('no consulta el equipo para quien el API no se lo permite', () => {
    // Sin manejador para `estado-equipo`: una petición haría fallar la prueba.
    renderizar(['operacion'])

    expect(screen.queryByText('Equipo desconectado')).not.toBeInTheDocument()
    expect(screen.getByText('Cobranza vencida')).toBeInTheDocument()
  })

  it('avisa si no pudo consultar el estado del equipo, sin mostrar un número', async () => {
    server.use(http.get(`${baseUrl}/empresa/estado-equipo`, () => problemHttpResponse(500, 'error-interno')))

    renderizar(['soporte'])

    const equipo = cifra('Equipo desconectado')
    expect(await within(equipo).findByText('No se pudo consultar el estado del equipo.')).toBeInTheDocument()
    expect(within(equipo).getByText('—')).toBeInTheDocument()
  })
})
