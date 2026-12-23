import { createRootRoute, createRoute } from '@tanstack/react-router'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { dobleFactorKeys } from '../hooks/doble-factor.keys'

import { PaginaCodigosRecuperacion } from './pagina-codigos-recuperacion'
import { crearDestinoLento, crearQueryClientDePrueba, dibujarEnRouter } from './test-router'

const CODIGOS = Array.from({ length: 10 }, (_, numero) => `aaaaa-bbbb${numero}`)

/** Los códigos recién generados en la caché y un destino cuyo cargador tarda lo que la prueba quiera. */
function dibujar({ conCodigos = true }: { conCodigos?: boolean } = {}) {
  const raiz = createRootRoute()
  const destino = crearDestinoLento(raiz, '/destino')
  const arbol = raiz.addChildren([
    createRoute({
      getParentRoute: () => raiz,
      path: '/codigos-recuperacion',
      validateSearch: (busqueda: Record<string, unknown>) => ({
        volver: typeof busqueda.volver === 'string' ? busqueda.volver : undefined,
      }),
      component: PaginaCodigosRecuperacion,
    }),
    createRoute({
      getParentRoute: () => raiz,
      path: '/',
      component: () => <h1>Inicio</h1>,
    }),
    destino.ruta,
  ])
  const queryClient = crearQueryClientDePrueba()
  if (conCodigos) queryClient.setQueryData(dobleFactorKeys.codigosRecuperacion, CODIGOS)
  const router = dibujarEnRouter(arbol, {
    ruta: '/codigos-recuperacion?volver=/destino',
    queryClient,
  })
  return { router, destino, usuario: userEvent.setup() }
}

const boton = () => screen.getByRole('button', { name: 'Entrar al sistema' })

describe('códigos de recuperación: entrar al sistema', () => {
  it('sin códigos en caché redirige al inicio', async () => {
    const { router } = dibujar({ conCodigos: false })

    expect(await screen.findByRole('heading', { name: 'Inicio' })).toBeVisible()
    expect(router.state.location.pathname).toBe('/')
  })

  it('sin confirmar que se guardaron, el botón sigue inactivo y sin espera', async () => {
    dibujar()

    expect(await screen.findByRole('button', { name: 'Entrar al sistema' })).toBeDisabled()
    expect(boton()).not.toHaveAttribute('aria-busy')
  })

  it('descarga los códigos en codigos-recuperacion-sistema-interno.txt', async () => {
    const { usuario } = dibujar()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    const originalCreateElement = document.createElement.bind(document)
    let nombreArchivo = ''
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const elemento = originalCreateElement(tagName)
      if (tagName === 'a') {
        Object.defineProperty(elemento, 'download', {
          set(valor: string) {
            nombreArchivo = valor
          },
          get() {
            return nombreArchivo
          },
        })
      }
      return elemento
    })

    await usuario.click(await screen.findByRole('button', { name: 'Descargar .txt' }))

    expect(nombreArchivo).toBe('codigos-recuperacion-sistema-interno.txt')
    expect(click).toHaveBeenCalledTimes(1)
    vi.restoreAllMocks()
  })

  it('mantiene el botón en espera y la casilla inactiva hasta que termina de cargar el destino', async () => {
    const { router, destino, usuario } = dibujar()
    await usuario.click(await screen.findByRole('checkbox'))

    await usuario.click(boton())
    await waitFor(() => expect(destino.cargas()).toBe(1))

    expect(boton()).toHaveAttribute('aria-busy', 'true')
    expect(boton()).toBeDisabled()
    expect(screen.getByRole('checkbox')).toBeDisabled()
    expect(screen.getByText('Entrando al sistema…')).toHaveAttribute('role', 'status')
    destino.permitir()

    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
    expect(router.state.location.pathname).toBe('/destino')
  })

  it('un clic doble y otro clic mientras entra navegan una sola vez', async () => {
    const { destino, usuario } = dibujar()
    await usuario.click(await screen.findByRole('checkbox'))

    await usuario.dblClick(boton())
    await waitFor(() => expect(destino.cargas()).toBe(1))
    await usuario.click(boton())
    await usuario.click(screen.getByRole('checkbox'))

    expect(destino.cargas()).toBe(1)
    expect(screen.getByRole('checkbox')).toBeChecked()

    destino.permitir()
    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
    expect(destino.cargas()).toBe(1)
  })
})
