import { useMutation } from '@tanstack/react-query'

import {
  buscarResidente,
  cerrarSesionesResidente,
  reenviarEnlaceAdministrador,
  restablecerDobleFactorAdministrador,
} from '../api/soporte.api'
import type { DatosBusquedaResidente, DatosCierreSesionesResidente, DatosCodigoSoporte } from '../types'

/** Búsqueda explícita con teléfono y motivo: `gcTime: 0` para no retener el teléfono en caché. */
export function useBuscarResidente() {
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    retry: false,
    mutationFn: (datos: DatosBusquedaResidente) => buscarResidente(datos),
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0`. */
export function useCerrarSesionesResidente() {
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({
      fraccionamientoId,
      residenteId,
      datos,
    }: {
      fraccionamientoId: string
      residenteId: string
      datos: DatosCierreSesionesResidente
    }) => cerrarSesionesResidente(fraccionamientoId, residenteId, datos),
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0`. */
export function useRestablecerDobleFactorAdministrador() {
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({
      fraccionamientoId,
      administradorId,
      datos,
    }: {
      fraccionamientoId: string
      administradorId: string
      datos: DatosCodigoSoporte
    }) => restablecerDobleFactorAdministrador(fraccionamientoId, administradorId, datos),
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0`. */
export function useReenviarEnlaceAdministrador() {
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({
      fraccionamientoId,
      administradorId,
      datos,
    }: {
      fraccionamientoId: string
      administradorId: string
      datos: DatosCodigoSoporte
    }) => reenviarEnlaceAdministrador(fraccionamientoId, administradorId, datos),
  })
}
