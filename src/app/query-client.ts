import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'
import { z } from 'zod'

import { ApiError } from '@/lib/api/client'
import { classifyError } from '@/lib/api/errors'

const MAX_QUERY_RETRIES = 2

/**
 * Reintenta hasta 2 veces las fallas que pueden resolverse solas: sin red o error del servidor (5xx). Un 4xx
 * (también el 429) o una respuesta que no pasa Zod volverían a fallar.
 */
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_QUERY_RETRIES) return false
  const kind = classifyError(error)
  return kind === 'network' || kind === 'server'
}

/** El API ya no reconoce la sesión. Los otros 401, los del inicio de sesión, son parte de ese flujo. */
function isSessionLost(error: unknown): boolean {
  return error instanceof ApiError && error.slug === 'no-autenticado'
}

/**
 * Lo que una consulta o mutación fallida avisa fuera de su pantalla: que la sesión se perdió y, solo en
 * desarrollo, el detalle de una respuesta que no pasa el esquema de su entidad (en pantalla,
 * `getErrorMessage` solo dice «respuesta no válida»).
 */
function reportQueryError(error: unknown, onSessionLost: (() => void) | undefined): void {
  if (isSessionLost(error)) onSessionLost?.()
  if (import.meta.env.DEV && error instanceof z.ZodError) console.error(z.prettifyError(error))
}

/**
 * Un solo `QueryClient` para toda la aplicación. Las mutaciones no se reintentan: la operación podría
 * aplicarse dos veces.
 */
export function createQueryClient({ onSessionLost }: { onSessionLost?: () => void } = {}): QueryClient {
  const onError = (error: unknown) => reportQueryError(error, onSessionLost)
  return new QueryClient({
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
    defaultOptions: {
      queries: { staleTime: 30 * 1000, refetchOnWindowFocus: true, retry: shouldRetryQuery },
      mutations: { retry: 0 },
    },
  })
}
