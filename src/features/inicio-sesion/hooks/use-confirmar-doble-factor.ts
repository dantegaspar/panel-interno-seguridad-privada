import { useMutation, useQueryClient } from '@tanstack/react-query'

import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'

import { confirmarDobleFactor } from '../api/doble-factor.api'
import { dobleFactorKeys } from './doble-factor.keys'

/**
 * Confirma el alta del autenticador con el primer código.
 *
 * Al confirmar, guarda la sesión completa y los códigos de recuperación en caché sin borrar el alta
 * (la pantalla del QR sigue montada hasta navegar y su `gcTime: 0` la limpia al desmontar). Con
 * `meta: { silent: true }` y `gcTime: 0`, el error se muestra en pantalla y ni el código ni los
 * códigos de recuperación permanecen en la caché de mutaciones al salir.
 */
export function useConfirmarDobleFactor() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: confirmarDobleFactor,
    onSuccess: ({ sesion, codigosRecuperacion }) => {
      queryClient.setQueryData(sesionKeys.all, sesion)
      queryClient.setQueryData(dobleFactorKeys.codigosRecuperacion, codigosRecuperacion)
    },
  })
}
