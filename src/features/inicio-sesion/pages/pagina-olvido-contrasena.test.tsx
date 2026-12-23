import { createRootRoute, createRoute } from '@tanstack/react-router'
import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'

import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'

import { PaginaOlvidoContrasena } from './pagina-olvido-contrasena'
import { dibujarEnRouter } from './test-router'

const OLVIDO = '*/api/v1/empresa/sesion/contrasena/olvido'

const servidor = createMswServer(
  http.get('*/api/v1/empresa/sesion/csrf', () => new HttpResponse(null, { status: 204 })),
)

function dibujar() {
  const raiz = createRootRoute()
  const arbol = raiz.addChildren([
    createRoute({ getParentRoute: () => raiz, path: '/olvido', component: PaginaOlvidoContrasena }),
    createRoute({ getParentRoute: () => raiz, path: '/ingresar', component: () => <h1>Ingresar</h1> }),
  ])
  const router = dibujarEnRouter(arbol, { ruta: '/olvido' })
  return { router, usuario: userEvent.setup() }
}

describe('olvidé mi contraseña', () => {
  it('envía el correo y muestra el mensaje del backend', async () => {
    let recibido: unknown
    servidor.use(
      http.post(OLVIDO, async ({ request }) => {
        recibido = await request.json()
        return HttpResponse.json(
          { mensaje: 'Si el correo corresponde a una cuenta vigente, recibirá un enlace.' },
          { status: 202 },
        )
      }),
    )
    const { usuario } = dibujar()

    await usuario.type(await screen.findByLabelText(/correo/i), 'ana@islasgower.mx')
    await usuario.click(screen.getByRole('button', { name: 'Enviar enlace' }))

    expect(
      await screen.findByText('Si el correo corresponde a una cuenta vigente, recibirá un enlace.'),
    ).toBeVisible()
    expect(recibido).toEqual({ correo: 'ana@islasgower.mx' })
  })

  it('muestra el error del backend si la petición falla', async () => {
    servidor.use(
      http.post(OLVIDO, () =>
        problemHttpResponse(429, 'demasiadas-solicitudes', {}, { 'Retry-After': '60' }),
      ),
    )
    const { usuario } = dibujar()

    await usuario.type(await screen.findByLabelText(/correo/i), 'ana@islasgower.mx')
    await usuario.click(screen.getByRole('button', { name: 'Enviar enlace' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Hubo demasiados intentos seguidos. Intente de nuevo en 1 minuto.',
    )
  })
})
