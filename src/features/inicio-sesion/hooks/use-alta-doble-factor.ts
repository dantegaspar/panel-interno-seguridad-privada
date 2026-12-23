import { queryOptions, useQuery } from '@tanstack/react-query'

import { generarAltaDobleFactor } from '../api/doble-factor.api'
import { dobleFactorKeys } from './doble-factor.keys'

/**
 * Opciones de consulta para generar el alta del doble factor (2FA / TOTP).
 *
 * Con `staleTime: Infinity` evita llamadas repetidas que reemplacen el secreto mientras se configura,
 * con `gcTime: 0` descarta el secreto al desmontar la pantalla y con `retry: false` no reintenta al fallar.
 */
export const altaDobleFactorQueryOptions = queryOptions({
  queryKey: dobleFactorKeys.alta,
  queryFn: generarAltaDobleFactor,
  staleTime: Infinity,
  gcTime: 0,
  retry: false,
})

/** Solicita el secreto TOTP y la URI del QR para activar la verificación en dos pasos. */
export function useAltaDobleFactor() {
  return useQuery(altaDobleFactorQueryOptions)
}
