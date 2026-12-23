import { createRootRoute, createRoute } from '@tanstack/react-router'
import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'

import { PaginaDefinirContrasena } from './pagina-definir-contrasena'
import { dibujarEnRouter } from './test-router'

const DEFINIR = '*/api/v1/empresa/sesion/contrasena/definir'
const CONTRASENA_VALIDA = 'Segura#2026Ab'

const servidor = createMswServer(
  http.get('*/api/v1/empresa/sesion/csrf', () => new HttpResponse(null, { status: 204 })),
)

function dibujar(ruta = '/definir-contrasena?token=tok-123&correo=ana%40islasgower.mx') {
  const raiz = createRootRoute()
  const arbol = raiz.addChildren([
    createRoute({
      getParentRoute: () => raiz,
      path: '/definir-contrasena',
      validateSearch: (busqueda: Record<string, unknown>) => ({
        token: typeof busqueda.token === 'string' ? busqueda.token : undefined,
        correo: typeof busqueda.correo === 'string' ? busqueda.correo : undefined,
      }),
      component: PaginaDefinirContrasena,
    }),
    createRoute({ getParentRoute: () => raiz, path: '/olvido', component: () => <h1>Olvido</h1> }),
    createRoute({ getParentRoute: () => raiz, path: '/ingresar', component: () => <h1>Ingresar</h1> }),
  ])
  const router = dibujarEnRouter(arbol, { ruta })
  return { router, usuario: userEvent.setup() }
}

async function llenarContrasenas(usuario: ReturnType<typeof userEvent.setup>, valor = CONTRASENA_VALIDA) {
  await usuario.type(await screen.findByLabelText(/^contraseña nueva/i), valor)
  await usuario.type(screen.getByLabelText(/^confirme la contraseña/i), valor)
}

const boton = () => screen.getByRole('button', { name: 'Guardar contraseña' })

describe('definir contraseña', () => {
  it('sin token o correo muestra enlace incompleto y enlaza a /olvido', async () => {
    dibujar('/definir-contrasena?token=solo-token')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'El enlace está incompleto. Ábralo de nuevo desde el correo o pida otro.',
    )
    expect(screen.getByRole('link', { name: 'Pedir otro enlace' })).toHaveAttribute('href', '/olvido')
  })

  it('al guardar, envía los datos y navega a /ingresar reemplazando el historial', async () => {
    let recibido: unknown
    servidor.use(
      http.post(DEFINIR, async ({ request }) => {
        recibido = await request.json()
        return new HttpResponse(null, { status: 204 })
      }),
    )
    const { router, usuario } = dibujar()
    await llenarContrasenas(usuario)

    await usuario.click(boton())

    expect(await screen.findByRole('heading', { name: 'Ingresar' })).toBeVisible()
    expect(recibido).toEqual({
      token: 'tok-123',
      correo: 'ana@islasgower.mx',
      contrasena: CONTRASENA_VALIDA,
      contrasenaConfirmacion: CONTRASENA_VALIDA,
    })
    expect(router.state.location.pathname).toBe('/ingresar')
    expect(router.history.length).toBe(1)
  })

  it('un 422 con error en un campo se muestra en ese campo sin aviso general', async () => {
    servidor.use(
      http.post(DEFINIR, () =>
        problemHttpResponse(422, 'validacion', {
          errores: [{ campo: 'contrasena', mensaje: 'La contraseña aparece en filtraciones conocidas.' }],
        }),
      ),
    )
    const { usuario } = dibujar()
    await llenarContrasenas(usuario)

    await usuario.click(boton())

    await waitFor(() =>
      expect(screen.getByLabelText(/^contraseña nueva/i)).toHaveAccessibleDescription(
        'La contraseña aparece en filtraciones conocidas.',
      ),
    )
    expect(document.querySelector('[role="alert"].whitespace-pre-line')).toBeNull()
  })

  it('un 422 con error fuera de los campos visibles se muestra en el aviso general', async () => {
    servidor.use(
      http.post(DEFINIR, () =>
        problemHttpResponse(422, 'validacion', {
          errores: [
            { campo: 'contrasenaConfirmacion', mensaje: 'La confirmación no coincide.' },
            { campo: 'token', mensaje: 'El enlace ya venció.' },
          ],
        }),
      ),
    )
    const { usuario } = dibujar()
    await llenarContrasenas(usuario)

    await usuario.click(boton())

    await waitFor(() =>
      expect(document.querySelector('[role="alert"].whitespace-pre-line')?.textContent).toBe(
        'El enlace ya venció.',
      ),
    )
    expect(screen.getByLabelText(/^confirme la contraseña/i)).toHaveAccessibleDescription(
      'La confirmación no coincide.',
    )
  })
})
