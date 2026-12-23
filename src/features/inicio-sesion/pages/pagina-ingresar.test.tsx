import { QueryClientProvider } from '@tanstack/react-query'
import { createRootRoute, createRoute, RouterProvider } from '@tanstack/react-router'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it, vi } from 'vitest'

import { createAppRouter } from '@/app/router'
import { i18n } from '@/lib/i18n'
import { createMswServer } from '@/lib/testing/msw-server'
import { problemHttpResponse } from '@/lib/testing/problems'

import { PaginaIngresar } from './pagina-ingresar'
import { crearDestinoLento, crearQueryClientDePrueba, dibujarEnRouter } from './test-router'

vi.mock('@/entities/sesion/api/sesion.api', () => ({ obtenerSesion: vi.fn().mockResolvedValue(null) }))

const INGRESAR = '*/api/v1/empresa/sesion/ingresar'

const servidor = createMswServer(
  http.get('*/api/v1/empresa/sesion/csrf', () => new HttpResponse(null, { status: 204 })),
)

const SIN_CODIGO = { requiereDobleFactor: false, requiereAltaDobleFactor: false }

/** La pantalla de ingreso con un destino cuyo cargador tarda lo que la prueba quiera. */
function dibujar() {
  const raiz = createRootRoute()
  const destino = crearDestinoLento(raiz, '/destino')
  const arbol = raiz.addChildren([
    createRoute({
      getParentRoute: () => raiz,
      path: '/ingresar',
      validateSearch: (busqueda: Record<string, unknown>) => ({
        volver: typeof busqueda.volver === 'string' ? busqueda.volver : undefined,
      }),
      component: PaginaIngresar,
    }),
    createRoute({ getParentRoute: () => raiz, path: '/olvido', component: () => <h1>Olvido</h1> }),
    createRoute({
      getParentRoute: () => raiz,
      path: '/doble-factor',
      validateSearch: (busqueda: Record<string, unknown>) => ({
        volver: typeof busqueda.volver === 'string' ? busqueda.volver : undefined,
      }),
      component: () => <h1>Alta 2FA</h1>,
    }),
    createRoute({
      getParentRoute: () => raiz,
      path: '/verificar',
      validateSearch: (busqueda: Record<string, unknown>) => ({
        volver: typeof busqueda.volver === 'string' ? busqueda.volver : undefined,
      }),
      component: () => <h1>Verificar</h1>,
    }),
    destino.ruta,
  ])
  const router = dibujarEnRouter(arbol, { ruta: '/ingresar?volver=/destino' })
  return { router, destino, usuario: userEvent.setup() }
}

async function escribirCredenciales(usuario: ReturnType<typeof userEvent.setup>) {
  await usuario.type(await screen.findByLabelText(/correo/i), 'ana@islasgower.mx')
  await usuario.type(screen.getByLabelText(/^contraseña/i, { selector: 'input' }), 'secreta-123456')
}

const boton = () => screen.getByRole('button', { name: 'Continuar' })

describe('ingresar con correo y contraseña', () => {
  it('mantiene el botón en espera y el formulario inactivo hasta que termina de cargar el destino', async () => {
    let envios = 0
    servidor.use(
      http.post(INGRESAR, () => {
        envios += 1
        return HttpResponse.json(SIN_CODIGO)
      }),
    )
    const { destino, usuario } = dibujar()
    await escribirCredenciales(usuario)

    await usuario.click(boton())
    await waitFor(() => expect(destino.cargas()).toBe(1))

    expect(boton()).toHaveAttribute('aria-busy', 'true')
    expect(boton()).toBeDisabled()
    expect(screen.getByLabelText(/correo/i)).toBeDisabled()
    expect(screen.getByLabelText(/^contraseña/i, { selector: 'input' })).toBeDisabled()
    expect(screen.getByRole('link', { name: '¿Olvidó su contraseña?' })).toHaveAttribute(
      'aria-disabled',
      'true',
    )
    expect(boton().closest('fieldset')).toHaveAttribute('aria-busy', 'true')
    const anuncio = screen.getByText('Validando credenciales…')
    expect(anuncio).toHaveAttribute('role', 'status')
    expect(anuncio.closest('[aria-busy="true"]')).toBeNull()

    destino.permitir()

    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
    expect(envios).toBe(1)
  })

  it('sin autenticador activo manda a /doble-factor conservando volver, aunque requiereDobleFactor sea verdadero', async () => {
    servidor.use(
      http.post(INGRESAR, () =>
        HttpResponse.json({ requiereDobleFactor: true, requiereAltaDobleFactor: true }),
      ),
    )
    const { router, usuario } = dibujar()
    await escribirCredenciales(usuario)

    await usuario.click(boton())

    expect(await screen.findByRole('heading', { name: 'Alta 2FA' })).toBeVisible()
    expect(router.state.location.pathname).toBe('/doble-factor')
    expect(router.state.location.search).toEqual({ volver: '/destino' })
  })

  it('con autenticador activo manda a /verificar conservando volver', async () => {
    servidor.use(
      http.post(INGRESAR, () =>
        HttpResponse.json({ requiereDobleFactor: true, requiereAltaDobleFactor: false }),
      ),
    )
    const { router, usuario } = dibujar()
    await escribirCredenciales(usuario)

    await usuario.click(boton())

    expect(await screen.findByRole('heading', { name: 'Verificar' })).toBeVisible()
    expect(router.state.location.pathname).toBe('/verificar')
    expect(router.state.location.search).toEqual({ volver: '/destino' })
  })

  it('con las credenciales rechazadas, reactiva el formulario, muestra el aviso y deja escribir de nuevo', async () => {
    servidor.use(
      http.post(INGRESAR, () =>
        problemHttpResponse(401, 'credenciales-invalidas', {
          detail: 'El correo o la contraseña no son correctos.',
        }),
      ),
    )
    const { destino, usuario } = dibujar()
    await escribirCredenciales(usuario)

    await usuario.click(boton())

    expect(await screen.findByRole('alert')).toHaveTextContent('El correo o la contraseña no son correctos.')
    expect(boton()).toBeEnabled()
    expect(boton()).not.toHaveAttribute('aria-busy')
    expect(screen.getByLabelText(/correo/i)).toBeEnabled()
    expect(screen.getByRole('link', { name: '¿Olvidó su contraseña?' })).not.toHaveAttribute('aria-disabled')
    await waitFor(() => expect(screen.getByLabelText(/^contraseña/i, { selector: 'input' })).toHaveFocus())
    expect(screen.queryByText('Validando credenciales…')).not.toBeInTheDocument()
    expect(destino.cargas()).toBe(0)

    servidor.use(http.post(INGRESAR, () => HttpResponse.json(SIN_CODIGO)))
    await usuario.click(boton())
    destino.permitir()

    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
  })

  it('tras un rechazo, si un campo falla la validación, retira el aviso anterior y enfoca ese campo', async () => {
    servidor.use(
      http.post(INGRESAR, () =>
        problemHttpResponse(401, 'credenciales-invalidas', {
          detail: 'El correo o la contraseña no son correctos.',
        }),
      ),
    )
    const { usuario } = dibujar()
    await escribirCredenciales(usuario)
    await usuario.click(boton())
    expect(await screen.findByRole('alert')).toHaveTextContent('El correo o la contraseña no son correctos.')
    await waitFor(() => expect(screen.getByLabelText(/^contraseña/i, { selector: 'input' })).toHaveFocus())

    await usuario.clear(screen.getByLabelText(/correo/i))
    await usuario.click(boton())

    expect(await screen.findByText('Ingrese un correo electrónico válido')).toBeVisible()
    await waitFor(() =>
      expect(screen.queryByText('El correo o la contraseña no son correctos.')).not.toBeInTheDocument(),
    )
    await waitFor(() => expect(screen.getByLabelText(/correo/i)).toHaveFocus())
  })

  it('un clic doble y la tecla Intro mientras entra mandan una sola petición', async () => {
    let envios = 0
    servidor.use(
      http.post(INGRESAR, () => {
        envios += 1
        return HttpResponse.json(SIN_CODIGO)
      }),
    )
    const { destino, usuario } = dibujar()
    await escribirCredenciales(usuario)

    await usuario.dblClick(boton())
    await waitFor(() => expect(destino.cargas()).toBe(1))
    await usuario.click(boton())
    await usuario.type(screen.getByLabelText(/^contraseña/i, { selector: 'input' }), '{Enter}')
    await usuario.click(screen.getByRole('link', { name: '¿Olvidó su contraseña?' }))

    expect(envios).toBe(1)
    expect(screen.queryByRole('heading', { name: 'Olvido' })).not.toBeInTheDocument()

    destino.permitir()
    expect(await screen.findByRole('heading', { name: 'Destino' })).toBeVisible()
    expect(envios).toBe(1)
  })
})

function abrir(busqueda: string) {
  window.history.replaceState(null, '', `/ingresar${busqueda}`)
  const queryClient = crearQueryClientDePrueba()
  render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={createAppRouter(queryClient)} />
    </QueryClientProvider>,
  )
}

describe('aviso de sesión terminada en la pantalla de ingreso', () => {
  it('con la sesión terminada, avisa una sola vez que lo no guardado no se perdió sin motivo', async () => {
    abrir('?sesionTerminada=true&volver=%2Fclientes')

    expect(await screen.findByLabelText(/correo/i)).toBeVisible()
    const [anuncio, aviso, ...otras] = screen.getAllByRole('status')
    expect(anuncio).toBeEmptyDOMElement()
    expect(aviso).toHaveTextContent(i18n.t('inicioSesion:ingresar.sesionTerminada.titulo'))
    expect(aviso).toHaveTextContent(i18n.t('inicioSesion:ingresar.sesionTerminada.detalle'))
    expect(otras).toHaveLength(0)
  })

  it('al abrir la pantalla por cuenta propia, no hay aviso', async () => {
    abrir('')

    expect(await screen.findByLabelText(/correo/i)).toBeVisible()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })

  it('un valor que no sea verdadero se ignora', async () => {
    abrir('?sesionTerminada=quizas')

    expect(await screen.findByLabelText(/correo/i)).toBeVisible()
    expect(screen.getByRole('status')).toBeEmptyDOMElement()
  })
})
