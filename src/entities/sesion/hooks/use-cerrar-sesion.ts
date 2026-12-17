import { useMutation, useQueryClient } from '@tanstack/react-query'

import { cerrarSesion } from '../api/sesion.api'
import { sesionKeys } from './sesion.keys'
import { sesionQueryOptions } from './use-sesion'

/**
 * Cierra la sesión, vacía toda la caché de TanStack Query y deja la sesión como `null`: así consta que no la
 * hay y un 401 rezagado no guarda la ruta de quien salió.
 *
 * Se vacía todo, no solo la sesión, para que el siguiente usuario en el mismo navegador
 * no vea datos del anterior. La navegación a `/acceso/ingresar` la decide quien la llama.
 */
export function useCerrarSesion() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationKey: sesionKeys.cerrar,
    meta: { silent: true },
    mutationFn: cerrarSesion,
    onSuccess: () => {
      queryClient.clear()
      queryClient.setQueryData(sesionQueryOptions.queryKey, null)
    },
  })
}
