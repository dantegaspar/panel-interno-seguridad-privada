import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'

import { dobleFactorKeys } from './doble-factor.keys'

/**
 * Lee los códigos que dejó `useConfirmarDobleFactor` en la caché.
 *
 * Solo se muestran una vez: al recargar o entrar directo regresa `undefined` y al salir de la pantalla
 * se borran de la caché.
 */
export function useCodigosRecuperacion() {
  const queryClient = useQueryClient()
  // Se copian al estado al montar para que sigan en pantalla aunque StrictMode ejecute la limpieza en desarrollo.
  const [codigos] = useState(() => queryClient.getQueryData<string[]>(dobleFactorKeys.codigosRecuperacion))

  useEffect(
    () => () => queryClient.removeQueries({ queryKey: dobleFactorKeys.codigosRecuperacion }),
    [queryClient],
  )

  return codigos
}
