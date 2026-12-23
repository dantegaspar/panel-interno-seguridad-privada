import { QueryClient, QueryClientProvider, type DefaultOptions } from '@tanstack/react-query'
import {
  createMemoryHistory,
  createRoute,
  createRouter,
  RouterProvider,
  type AnyRoute,
} from '@tanstack/react-router'
import { render } from '@testing-library/react'
import { createElement } from 'react'

export const SESION_PRUEBA = {
  id: '00000000-0000-4000-8000-000000000001',
  nombre: 'Ana López',
  correo: 'ana@islasgower.mx',
  papeles: ['direccion'],
  expiraEn: '2026-12-23T00:00:00.000Z',
}

/** Un cliente de consultas sin reintentos: una falla se ve de inmediato. */
export function crearQueryClientDePrueba(consultas?: DefaultOptions['queries']) {
  return new QueryClient({ defaultOptions: { queries: { retry: false, ...consultas } } })
}

/** Dibuja un árbol de rutas con la historia en memoria, abierto en `ruta`, y devuelve su router. */
export function dibujarEnRouter(
  arbol: AnyRoute,
  { ruta = '/', queryClient = crearQueryClientDePrueba() }: { ruta?: string; queryClient?: QueryClient } = {},
) {
  const router = createRouter({ routeTree: arbol, history: createMemoryHistory({ initialEntries: [ruta] }) })
  render(
    createElement(QueryClientProvider, { client: queryClient }, createElement(RouterProvider, { router })),
  )
  return router
}

/** Destino cuyo cargador queda pendiente hasta que la prueba llama `permitir()`. */
export function crearDestinoLento(padre: AnyRoute, path: string, titulo = 'Destino') {
  let permitir!: () => void
  const compuerta = new Promise<void>((resolver) => {
    permitir = resolver
  })
  let cargas = 0
  const ruta = createRoute({
    getParentRoute: () => padre,
    path,
    loader: async () => {
      cargas += 1
      await compuerta
    },
    component: () => createElement('h1', null, titulo),
  })
  return { ruta, permitir, cargas: () => cargas }
}
