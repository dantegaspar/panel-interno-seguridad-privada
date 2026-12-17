import { createQueryClient } from './query-client'
import { createAppRouter } from './router'

/** El `QueryClient` y el router de la aplicación. El router recibe el `QueryClient` en su contexto. */
export function createApp() {
  const queryClient = createQueryClient()
  const router = createAppRouter(queryClient)
  return { queryClient, router }
}
