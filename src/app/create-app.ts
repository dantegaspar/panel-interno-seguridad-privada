import { createQueryClient } from './query-client'
import { createAppRouter } from './router'
import { redirectToLogin } from './session-redirect'

/**
 * El `QueryClient` y el router de la aplicación, ya conectados: el 401 de cualquier consulta lleva al inicio
 * de sesión. Se necesitan el uno al otro: el router recibe el `QueryClient` y este, al fallar, usa el router.
 */
export function createApp() {
  const queryClient = createQueryClient({ onSessionLost: () => void redirectToLogin(router, queryClient) })
  const router = createAppRouter(queryClient)
  return { queryClient, router }
}
