import { useMutation } from '@tanstack/react-query'

import { solicitarRestablecimientoContrasena } from '../api/sesion.api'

/** Pide el enlace de restablecimiento. La pantalla de olvido muestra su propio estado y error. */
export function useSolicitarRestablecimiento() {
  return useMutation({
    meta: { silent: true },
    mutationFn: solicitarRestablecimientoContrasena,
  })
}
