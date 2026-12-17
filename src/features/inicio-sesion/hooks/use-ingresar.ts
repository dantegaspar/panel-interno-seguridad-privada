import { useMutation } from '@tanstack/react-query'

import { ingresar } from '../api/sesion.api'

/**
 * Envía correo y contraseña. La pantalla de ingreso muestra su propio estado y error. Con `gcTime: 0`, la
 * contraseña no se queda en la caché de mutaciones al salir de la pantalla (si el envío sigue pendiente, en
 * cuanto termine).
 */
export function useIngresar() {
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ingresar,
  })
}
