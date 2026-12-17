import type { QueryClient } from '@tanstack/react-query'
import {
  createRouter,
  defaultStringifySearch,
  useRouter,
  type ErrorComponentProps,
} from '@tanstack/react-router'

import { useTranslation } from '@/lib/i18n'
import { EstadoError, EstadoNoEncontrado } from '@/components/patterns/estados'
import { Skeleton } from '@/components/ui/misc'

import { routeTree } from './routeTree.gen'
import type { ClaveSeccion } from './shell/navegacion'

export interface RouterContext {
  queryClient: QueryClient
}

export type AppRouter = ReturnType<typeof createAppRouter>

export function createAppRouter(queryClient: QueryClient) {
  return createRouter({
    routeTree,
    // Igual que `base` en vite.config.ts: `/` en desarrollo, `/<repositorio>/` en GitHub Pages.
    basepath: import.meta.env.BASE_URL,
    context: { queryClient },
    defaultPreload: 'intent',
    defaultPreloadStaleTime: 0,
    // Un cargador que aparece tras 1 s llega tarde: tras 150 ms ya hay silueta, y una vez visible no parpadea.
    defaultPendingMs: 150,
    defaultPendingMinMs: 300,
    scrollRestoration: true,
    // `?volver=/clientes` y no `?volver=%2Fclientes`: la `/` es válida en la búsqueda y se lee mejor.
    stringifySearch: (search) => defaultStringifySearch(search).replace(/%2F/gi, '/'),
    defaultPendingComponent: RouterPending,
    defaultErrorComponent: DefaultError,
    defaultNotFoundComponent: () => <RouterNotFound />,
  })
}

function RouterPending() {
  return (
    <div className="flex flex-col gap-4 p-6" aria-busy>
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96" />
      <Skeleton className="h-64 w-full" />
    </div>
  )
}

function DefaultError({ error, reset }: ErrorComponentProps) {
  const router = useRouter()
  // `reset` solo vuelve a dibujar: sin invalidar, lo que falló en `beforeLoad` o en el `loader` no se vuelve a pedir.
  return (
    <RouterError
      error={error}
      onRetry={() => void router.invalidate({ filter: (match) => match.status === 'error' }).then(reset)}
    />
  )
}

/** Pantalla de error de una ruta: `EstadoError` decide cómo se ve, nunca con el `message` técnico del error. */
export function RouterError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className="p-6">
      <EstadoError error={error} alReintentar={onRetry} />
    </div>
  )
}

function RouterNotFound() {
  const { t } = useTranslation('shell')
  return (
    <div className="p-6">
      <EstadoNoEncontrado titulo={t('noEncontrado.titulo')} descripcion={t('noEncontrado.descripcion')} />
    </div>
  )
}

declare module '@tanstack/react-router' {
  interface Register {
    router: AppRouter
  }
  interface StaticDataRouteOption {
    /** Sección del menú a la que pertenece la ruta: decide si lleva el matraz de datos de prueba. */
    seccion?: ClaveSeccion
  }
}
