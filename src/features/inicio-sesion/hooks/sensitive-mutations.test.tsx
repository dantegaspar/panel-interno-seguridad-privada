import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { confirmarDobleFactor } from '../api/doble-factor.api'
import { definirContrasena, ingresar, verificarDobleFactor } from '../api/sesion.api'

import { useConfirmarDobleFactor } from './use-confirmar-doble-factor'
import { useDefinirContrasena } from './use-definir-contrasena'
import { useIngresar } from './use-ingresar'
import { useVerificarDobleFactor } from './use-verificar-doble-factor'

vi.mock('../api/sesion.api', () => ({
  ingresar: vi.fn(() => Promise.resolve({})),
  verificarDobleFactor: vi.fn(() => Promise.resolve({})),
  definirContrasena: vi.fn(() => Promise.resolve()),
}))
vi.mock('../api/doble-factor.api', () => ({
  confirmarDobleFactor: vi.fn(() => Promise.resolve({ sesion: {}, codigosRecuperacion: ['aaaaa-bbbbb'] })),
}))

interface Envio<Datos> {
  mutateAsync: (datos: Datos) => Promise<unknown>
  data: unknown
  error: Error | null
}

interface Llamada {
  mockRejectedValueOnce: (error: Error) => unknown
}

/**
 * Prepara el caso de un hook. Al llamar lo que devuelve, monta una pantalla reducida al envío, con un
 * `QueryClient` real.
 */
function prepararEnvio<Datos>(
  useEnvio: () => Envio<Datos>,
  llamada: Llamada,
  [primero, segundo]: [Datos, Datos],
  respuesta: unknown,
) {
  return () => {
    const queryClient = new QueryClient()
    const pantalla = renderHook(useEnvio, {
      wrapper: ({ children }: { children: ReactNode }) => (
        <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
      ),
    })
    return {
      pantalla,
      llamada,
      primero,
      segundo,
      respuesta,
      enviar: () => pantalla.result.current.mutateAsync(primero),
      enviarOtraVez: () => pantalla.result.current.mutateAsync(segundo),
      /** Lo que se envió en cada mutación que sigue en la caché. */
      enCache: () =>
        queryClient
          .getMutationCache()
          .getAll()
          .map((mutacion) => mutacion.state.variables),
    }
  }
}

/** Deja correr la limpieza que `gcTime: 0` programa para la siguiente vuelta. */
const dejarLimpiar = () => act(() => new Promise<void>((resolve) => setTimeout(resolve, 10)))

const contrasenaNueva = (contrasena: string) => ({
  token: 'token-de-prueba',
  correo: 'a@ejemplo.test',
  contrasena,
  contrasenaConfirmacion: contrasena,
})

const CODIGOS = { codigosRecuperacion: ['aaaaa-bbbbb'] }

const CASOS = [
  [
    'la contraseña al ingresar',
    prepararEnvio(
      useIngresar,
      vi.mocked(ingresar),
      [
        { correo: 'a@ejemplo.test', contrasena: 'secreta-111111' },
        { correo: 'a@ejemplo.test', contrasena: 'secreta-222222' },
      ],
      {},
    ),
  ],
  [
    'el código al verificar',
    prepararEnvio(useVerificarDobleFactor, vi.mocked(verificarDobleFactor), ['111111', '222222'], {}),
  ],
  [
    'el código y la respuesta del alta',
    prepararEnvio(useConfirmarDobleFactor, vi.mocked(confirmarDobleFactor), ['111111', '222222'], {
      sesion: {},
      ...CODIGOS,
    }),
  ],
  [
    'el token y la contraseña nueva',
    prepararEnvio(
      useDefinirContrasena,
      vi.mocked(definirContrasena),
      [contrasenaNueva('secreta-111111'), contrasenaNueva('secreta-222222')],
      undefined,
    ),
  ],
] as const

describe('lo sensible no se queda en la caché de mutaciones', () => {
  it.each(CASOS)(
    '%s: con la pantalla montada queda solo el último envío, con su respuesta; al salir, ninguno',
    async (_dato, montar) => {
      const { pantalla, segundo, respuesta, enviar, enviarOtraVez, enCache } = montar()

      await act(enviar)
      await act(enviarOtraVez)
      await dejarLimpiar()

      expect(enCache()).toEqual([segundo])
      expect(pantalla.result.current.data).toEqual(respuesta)

      pantalla.unmount()
      await waitFor(() => expect(enCache()).toEqual([]))
    },
  )

  it.each(CASOS)(
    '%s: si el envío falla, la pantalla conserva el error; al salir tampoco queda',
    async (_dato, montar) => {
      const { pantalla, llamada, primero, enviar, enCache } = montar()
      llamada.mockRejectedValueOnce(new Error('rechazado'))

      await act(() => expect(enviar()).rejects.toThrow('rechazado'))
      await dejarLimpiar()

      expect(enCache()).toEqual([primero])
      expect(pantalla.result.current.error).toHaveProperty('message', 'rechazado')

      pantalla.unmount()
      await waitFor(() => expect(enCache()).toEqual([]))
    },
  )
})
