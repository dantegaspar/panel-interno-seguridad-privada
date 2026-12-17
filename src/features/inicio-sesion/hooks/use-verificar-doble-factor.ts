import { useMutation, useQueryClient } from '@tanstack/react-query'

import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'

import { verificarDobleFactor } from '../api/sesion.api'

/**
 * Segundo paso del inicio de sesión, con código del autenticador o de recuperación.
 *
 * Al verificar, guarda la sesión completa en la caché para que las rutas protegidas
 * no tengan que volver a pedirla. Es silenciosa: la pantalla muestra su propio error.
 * Con `gcTime: 0`, el código no se queda en la caché de mutaciones al salir de la pantalla (si el envío sigue
 * pendiente, en cuanto termine).
 */
export function useVerificarDobleFactor() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: verificarDobleFactor,
    onSuccess: (sesion) => queryClient.setQueryData(sesionKeys.all, sesion),
  })
}
