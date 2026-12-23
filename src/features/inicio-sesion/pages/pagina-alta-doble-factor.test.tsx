import { createRootRoute, createRoute } from '@tanstack/react-router'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'

import { PaginaAltaDobleFactor } from './pagina-alta-doble-factor'
import { crearDestinoLento, dibujarEnRouter, SESION_PRUEBA } from './test-router'

const ALTA = '*/api/v1/empresa/sesion/doble-factor/alta'
const CONFIRMACION = '*/api/v1/empresa/sesion/doble-factor/confirmacion'
const RECHAZO = 'El código no es correcto.'

const servidor = createMswServer()

const confirmado = () =>
  HttpResponse.json({ sesion: SESION_PRUEBA, codigosRecuperacion: ['aaaaa-bbbb1', 'aaaaa-bbbb2'] })
const rechazado = () => problemHttpResponse(401, 'codigo-invalido', { detail: RECHAZO })

/**
 * La pantalla del alta, ya con su clave, y la de los códigos de recuperación con un cargador que tarda lo que
 * la prueba quiera. Cuenta cuántas veces se pide el alta y cuántas se envía el código.
 */
async function dibujar(responder: () => Response = confirmado) {
  const peticiones = { altas: 0, envios: 0 }
  servidor.use(
    http.post(ALTA, () => {
      peticiones.altas += 1
      return HttpResponse.json({
        otpauthUri: 'otpauth://totp/SistemaInterno:prueba',
        secreto: 'AAAABBBBCCCCDDDD',
      })
    }),
    http.post(CONFIRMACION, () => {
      peticiones.envios += 1
      return responder()
    }),
  )
  const raiz = createRootRoute()
  const destino = crearDestinoLento(raiz, '/codigos-recuperacion')
  const arbol = raiz.addChildren([
    createRoute({
      getParentRoute: () => raiz,
      path: '/doble-factor',
      validateSearch: (busqueda: Record<string, unknown>) => ({
        volver: typeof busqueda.volver === 'string' ? busqueda.volver : undefined,
      }),
      component: PaginaAltaDobleFactor,
    }),
    destino.ruta,
  ])
  const router = dibujarEnRouter(arbol, { ruta: '/doble-factor' })
  expect(await screen.findByText('AAAA BBBB CCCC DDDD')).toBeVisible()
  return { router, destino, peticiones, usuario: userEvent.setup() }
}

const campo = () => screen.getByRole('textbox')
const boton = () => screen.getByRole('button', { name: 'Confirmar y activar' })

describe('alta de la verificación en dos pasos: confirmar el código', () => {
  it('con el sexto dígito se envía solo y todo sigue inactivo hasta que carga la pantalla de los códigos', async () => {
    const { router, destino, peticiones, usuario } = await dibujar()

    await usuario.type(campo(), '123456')
    await waitFor(() => expect(destino.cargas()).toBe(1))

    expect(boton()).toHaveAttribute('aria-busy', 'true')
    expect(boton()).toBeDisabled()
    expect(campo()).toBeDisabled()
    expect(campo().closest('fieldset')).toHaveAttribute('aria-busy', 'true')
    const anuncio = screen.getByText('Verificando el código…')
    expect(anuncio).toHaveAttribute('role', 'status')
    expect(anuncio.closest('[aria-busy="true"]')).toBeNull()

    destino.permitir()

    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
    expect(peticiones).toEqual({ altas: 1, envios: 1 })
    expect(router.history.length).toBe(2)
  })

  it('el envío automático, un clic y la tecla Intro mientras avanza mandan una sola petición', async () => {
    const { destino, peticiones, usuario } = await dibujar()

    await usuario.type(campo(), '123456')
    await waitFor(() => expect(destino.cargas()).toBe(1))
    await usuario.click(boton())
    await usuario.keyboard('{Backspace}6{Enter}')

    expect(peticiones).toEqual({ altas: 1, envios: 1 })

    destino.permitir()
    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
    expect(peticiones).toEqual({ altas: 1, envios: 1 })
  })

  it('con el código rechazado, reactiva el campo, muestra el aviso y devuelve el foco, sin pedir otra clave', async () => {
    const { destino, peticiones, usuario } = await dibujar(rechazado)

    await usuario.type(campo(), '123456')

    expect(await screen.findByRole('alert')).toHaveTextContent(RECHAZO)
    expect(boton()).toBeEnabled()
    expect(boton()).not.toHaveAttribute('aria-busy')
    expect(campo()).toBeEnabled()
    await waitFor(() => expect(campo()).toHaveFocus())
    expect(screen.queryByText('Verificando el código…')).not.toBeInTheDocument()
    expect(screen.getByText('AAAA BBBB CCCC DDDD')).toBeVisible()
    expect(peticiones.altas).toBe(1)
    expect(destino.cargas()).toBe(0)
  })

  it('tras un rechazo, si el código no pasa la validación, retira el aviso anterior', async () => {
    const { peticiones, usuario } = await dibujar(rechazado)
    await usuario.type(campo(), '123456')
    expect(await screen.findByRole('alert')).toHaveTextContent(RECHAZO)
    await waitFor(() => expect(campo()).toHaveFocus())

    await usuario.clear(campo())
    await usuario.click(boton())

    expect(await screen.findByText('El código tiene 6 dígitos')).toBeVisible()
    await waitFor(() => expect(screen.queryByText(RECHAZO)).not.toBeInTheDocument())
    await waitFor(() => expect(campo()).toHaveFocus())
    expect(peticiones.envios).toBe(1)
  })
})
