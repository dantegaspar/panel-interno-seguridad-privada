import { useMutation } from '@tanstack/react-query'

import { definirContrasena } from '../api/sesion.api'

/**
 * Guarda la contraseña nueva con el enlace recibido. La pantalla muestra su propio estado y error. Con
 * `gcTime: 0`, ni los datos del enlace ni la contraseña se quedan en la caché de mutaciones al salir
 * (si el envío sigue pendiente, en cuanto termine).
 */
export function useDefinirContrasena() {
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: definirContrasena,
  })
}
