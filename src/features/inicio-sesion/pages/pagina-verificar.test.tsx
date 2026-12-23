import { createRootRoute, createRoute, redirect } from '@tanstack/react-router'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'

import { PaginaVerificar } from './pagina-verificar'
import { crearDestinoLento, dibujarEnRouter, SESION_PRUEBA } from './test-router'

const VERIFICAR = '*/api/v1/empresa/sesion/verificar'

const servidor = createMswServer()

/** La pantalla del código con un destino cuyo cargador tarda lo que la prueba quiera. */
function dibujar({ pasaPorInicio = false } = {}) {
  const raiz = createRootRoute()
  const destino = crearDestinoLento(raiz, '/destino')
  const arbol = raiz.addChildren([
    createRoute({
      getParentRoute: () => raiz,
      path: '/verificar',
      validateSearch: (busqueda: Record<string, unknown>) => ({
        volver: typeof busqueda.volver === 'string' ? busqueda.volver : undefined,
      }),
      component: PaginaVerificar,
    }),
    createRoute({
      getParentRoute: () => raiz,
      path: '/recuperacion',
      component: () => <h1>Recuperación</h1>,
    }),
    destino.ruta,
    createRoute({
      getParentRoute: () => raiz,
      path: '/',
      beforeLoad: () => {
        throw redirect({ href: '/destino' })
      },
    }),
  ])
  const router = dibujarEnRouter(arbol, {
    ruta: pasaPorInicio ? '/verificar' : '/verificar?volver=/destino',
  })
  return { router, destino, usuario: userEvent.setup() }
}

const campo = () => screen.getByRole('textbox')
const boton = () => screen.getByRole('button', { name: 'Verificar' })

describe('verificar con el código del autenticador', () => {
  it('con el sexto dígito se envía solo y todo sigue inactivo hasta que termina de cargar el destino', async () => {
    let envios = 0
    servidor.use(
      http.post(VERIFICAR, () => {
        envios += 1
        return HttpResponse.json(SESION_PRUEBA)
      }),
    )
    const { destino, usuario } = dibujar()

    await usuario.type(await screen.findByRole('textbox'), '123456')
    await waitFor(() => expect(destino.cargas()).toBe(1))

    expect(boton()).toHaveAttribute('aria-busy', 'true')
    expect(boton()).toBeDisabled()
    expect(campo()).toBeDisabled()
    expect(screen.getByRole('link', { name: 'Usar un código de recuperación' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(boton().closest('fieldset')).toHaveAttribute('aria-busy', 'true')
    const anuncio = screen.getByText('Verificando el código…')
    expect(anuncio).toHaveAttribute('role', 'status')
    expect(anuncio.closest('[aria-busy="true"]')).toBeNull()

    destino.permitir()

    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
    expect(envios).toBe(1)
  })

  it('sin ruta guardada, sigue inactivo mientras `/` redirige y carga el destino', async () => {
    servidor.use(http.post(VERIFICAR, () => HttpResponse.json(SESION_PRUEBA)))
    const { destino, usuario } = dibujar({ pasaPorInicio: true })

    await usuario.type(await screen.findByRole('textbox'), '123456')
    await waitFor(() => expect(destino.cargas()).toBe(1))

    expect(boton()).toHaveAttribute('aria-busy', 'true')
    expect(campo()).toBeDisabled()
    expect(campo().closest('fieldset')).toHaveAttribute('aria-busy', 'true')

    destino.permitir()

    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
  })

  it('con el código rechazado, reactiva el campo, muestra el aviso y devuelve el foco', async () => {
    servidor.use(
      http.post(VERIFICAR, () =>
        problemHttpResponse(401, 'codigo-invalido', { detail: 'El código no es correcto.' }),
      ),
    )
    const { destino, usuario } = dibujar()

    await usuario.type(await screen.findByRole('textbox'), '123456')

    expect(await screen.findByRole('alert')).toHaveTextContent('El código no es correcto.')
    expect(boton()).toBeEnabled()
    expect(boton()).not.toHaveAttribute('aria-busy')
    expect(campo()).toBeEnabled()
    expect(screen.getByRole('link', { name: 'Usar un código de recuperación' })).not.toHaveAttribute(
      'aria-disabled',
    )
    await waitFor(() => expect(campo()).toHaveFocus())
    expect(screen.queryByText('Verificando el código…')).not.toBeInTheDocument()
    expect(destino.cargas()).toBe(0)

    servidor.use(http.post(VERIFICAR, () => HttpResponse.json(SESION_PRUEBA)))
    await usuario.click(boton())
    destino.permitir()

    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
  })

  it('tras un rechazo, si el código no pasa la validación, retira el aviso anterior', async () => {
    servidor.use(
      http.post(VERIFICAR, () =>
        problemHttpResponse(401, 'codigo-invalido', { detail: 'El código no es correcto.' }),
      ),
    )
    const { usuario } = dibujar()
    await usuario.type(await screen.findByRole('textbox'), '123456')
    expect(await screen.findByRole('alert')).toHaveTextContent('El código no es correcto.')
    await waitFor(() => expect(campo()).toHaveFocus())

    await usuario.clear(campo())
    await usuario.click(boton())

    expect(await screen.findByText('El código tiene 6 dígitos')).toBeVisible()
    await waitFor(() => expect(screen.queryByText('El código no es correcto.')).not.toBeInTheDocument())
    await waitFor(() => expect(campo()).toHaveFocus())
  })

  it('el envío automático, un clic y la tecla Intro mientras entra mandan una sola petición', async () => {
    let envios = 0
    servidor.use(
      http.post(VERIFICAR, () => {
        envios += 1
        return HttpResponse.json(SESION_PRUEBA)
      }),
    )
    const { destino, usuario } = dibujar()

    await usuario.type(await screen.findByRole('textbox'), '123456')
    await waitFor(() => expect(destino.cargas()).toBe(1))
    await usuario.click(boton())
    await usuario.keyboard('{Backspace}6{Enter}')
    await usuario.click(screen.getByRole('link', { name: 'Usar un código de recuperación' }))

    expect(envios).toBe(1)
    expect(screen.queryByRole('heading', { name: 'Recuperación' })).not.toBeInTheDocument()

    destino.permitir()
    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
    expect(envios).toBe(1)
  })
})
