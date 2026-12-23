import { createRootRoute, createRoute } from '@tanstack/react-router'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'

import { PaginaVerificarRecuperacion } from './pagina-verificar-recuperacion'
import { crearDestinoLento, dibujarEnRouter, SESION_PRUEBA } from './test-router'

const VERIFICAR = '*/api/v1/empresa/sesion/verificar'

const servidor = createMswServer()

/** La pantalla del código de recuperación con un destino cuyo cargador tarda lo que la prueba quiera. */
function dibujar() {
  const raiz = createRootRoute()
  const destino = crearDestinoLento(raiz, '/destino')
  const arbol = raiz.addChildren([
    createRoute({
      getParentRoute: () => raiz,
      path: '/recuperacion',
      validateSearch: (busqueda: Record<string, unknown>) => ({
        volver: typeof busqueda.volver === 'string' ? busqueda.volver : undefined,
      }),
      component: PaginaVerificarRecuperacion,
    }),
    createRoute({
      getParentRoute: () => raiz,
      path: '/verificar',
      component: () => <h1>Autenticador</h1>,
    }),
    destino.ruta,
  ])
  const router = dibujarEnRouter(arbol, { ruta: '/recuperacion?volver=/destino' })
  return { router, destino, usuario: userEvent.setup() }
}

const campo = () => screen.getByLabelText(/código de recuperación/i)
const boton = () => screen.getByRole('button', { name: 'Verificar' })
const ENLACE = 'Usar la aplicación de autenticación'

describe('verificar con un código de recuperación', () => {
  it('mantiene el botón en espera y el campo inactivo hasta que termina de cargar el destino', async () => {
    let envios = 0
    servidor.use(
      http.post(VERIFICAR, () => {
        envios += 1
        return HttpResponse.json(SESION_PRUEBA)
      }),
    )
    const { destino, usuario } = dibujar()
    await usuario.type(await screen.findByLabelText(/código de recuperación/i), 'abcde-fghij')

    await usuario.click(boton())
    await waitFor(() => expect(destino.cargas()).toBe(1))

    expect(boton()).toHaveAttribute('aria-busy', 'true')
    expect(boton()).toBeDisabled()
    expect(campo()).toBeDisabled()
    expect(screen.getByRole('link', { name: ENLACE })).toHaveAttribute('aria-disabled', 'true')
    expect(boton().closest('fieldset')).toHaveAttribute('aria-busy', 'true')
    const anuncio = screen.getByText('Verificando el código…')
    expect(anuncio).toHaveAttribute('role', 'status')
    expect(anuncio.closest('[aria-busy="true"]')).toBeNull()

    destino.permitir()

    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
    expect(envios).toBe(1)
  })

  it('con el código rechazado, reactiva el campo, muestra el aviso y devuelve el foco', async () => {
    servidor.use(
      http.post(VERIFICAR, () =>
        problemHttpResponse(401, 'codigo-invalido', { detail: 'El código no es correcto.' }),
      ),
    )
    const { destino, usuario } = dibujar()
    await usuario.type(await screen.findByLabelText(/código de recuperación/i), 'abcde-fghij')

    await usuario.click(boton())

    expect(await screen.findByRole('alert')).toHaveTextContent('El código no es correcto.')
    expect(boton()).toBeEnabled()
    expect(boton()).not.toHaveAttribute('aria-busy')
    expect(campo()).toBeEnabled()
    expect(screen.getByRole('link', { name: ENLACE })).not.toHaveAttribute('aria-disabled')
    await waitFor(() => expect(campo()).toHaveFocus())
    expect(screen.queryByText('Verificando el código…')).not.toBeInTheDocument()
    expect(destino.cargas()).toBe(0)

    servidor.use(http.post(VERIFICAR, () => HttpResponse.json(SESION_PRUEBA)))
    await usuario.click(boton())
    destino.permitir()

    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
  })

  it('tras un rechazo, si el campo queda vacío, retira el aviso anterior', async () => {
    servidor.use(
      http.post(VERIFICAR, () =>
        problemHttpResponse(401, 'codigo-invalido', { detail: 'El código no es correcto.' }),
      ),
    )
    const { usuario } = dibujar()
    await usuario.type(await screen.findByLabelText(/código de recuperación/i), 'abcde-fghij')
    await usuario.click(boton())
    expect(await screen.findByRole('alert')).toHaveTextContent('El código no es correcto.')
    await waitFor(() => expect(campo()).toHaveFocus())

    await usuario.clear(campo())
    await usuario.click(boton())

    expect(await screen.findByText('Ingrese uno de sus códigos de recuperación')).toBeVisible()
    await waitFor(() => expect(screen.queryByText('El código no es correcto.')).not.toBeInTheDocument())
    await waitFor(() => expect(campo()).toHaveFocus())
  })

  it('un clic doble y la tecla Intro mientras entra mandan una sola petición', async () => {
    let envios = 0
    servidor.use(
      http.post(VERIFICAR, () => {
        envios += 1
        return HttpResponse.json(SESION_PRUEBA)
      }),
    )
    const { destino, usuario } = dibujar()
    await usuario.type(await screen.findByLabelText(/código de recuperación/i), 'abcde-fghij')

    await usuario.dblClick(boton())
    await waitFor(() => expect(destino.cargas()).toBe(1))
    await usuario.click(boton())
    await usuario.type(campo(), '{Enter}')
    await usuario.click(screen.getByRole('link', { name: ENLACE }))

    expect(envios).toBe(1)
    expect(screen.queryByRole('heading', { name: 'Autenticador' })).not.toBeInTheDocument()

    destino.permitir()
    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
    expect(envios).toBe(1)
  })
})
