import { queryOptions, useQuery } from '@tanstack/react-query'

import { obtenerSesion } from '../api/sesion.api'
import { sesionKeys } from './sesion.keys'

/** Cuánto tiempo se considera vigente la sesión en caché antes de volver a pedirla. */
const CINCO_MINUTOS = 5 * 60 * 1000

/** Consulta de la sesión; la usan las rutas (`ensureQueryData`) y el hook. */
export const sesionQueryOptions = queryOptions({
  queryKey: sesionKeys.all,
  queryFn: ({ signal }) => obtenerSesion(signal),
  staleTime: CINCO_MINUTOS,
})

/** La sesión actual: `data` es la sesión, o `null` si nadie ha iniciado sesión. */
export function useSesion() {
  return useQuery(sesionQueryOptions)
}
