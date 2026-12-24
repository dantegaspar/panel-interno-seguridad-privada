import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'

import {
  cambiarPapelesPersonal,
  darDeAltaPersonal,
  darDeBajaPersonal,
  listarPersonal,
  listarTodoElPersonal,
  POR_PAGINA_PERSONAL,
} from '../api/personal.api'
import type { DatosAltaPersonal, DatosBajaPersonal, DatosCambiarPapeles } from '../types'
import { personalKeys } from './personal.keys'

export function useListaPersonal(pagina: number, { porPagina = POR_PAGINA_PERSONAL, enabled = true } = {}) {
  return useQuery({
    queryKey: personalKeys.lista(pagina, porPagina),
    queryFn: ({ signal }) => listarPersonal({ pagina, porPagina }, signal),
    placeholderData: keepPreviousData,
    enabled,
  })
}

/** Todo el personal vigente, para los selectores de otras pantallas. */
export function useOpcionesPersonal({ enabled = true } = {}) {
  return useQuery({
    queryKey: personalKeys.opciones(),
    queryFn: ({ signal }) => listarTodoElPersonal(signal),
    enabled,
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useDarDeAltaPersonal() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: (datos: DatosAltaPersonal) => darDeAltaPersonal(datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: personalKeys.listas() })
    },
  })
}

/**
 * Cambia los papeles de una persona. Si la persona es quien tiene la sesión abierta, invalida también la
 * sesión para que el menú y permisos se actualicen enseguida.
 */
export function useCambiarPapelesPersonal(sesionActualId: string | undefined) {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ personalId, datos }: { personalId: string; datos: DatosCambiarPapeles }) =>
      cambiarPapelesPersonal(personalId, datos),
    onSuccess: async (_respuesta, { personalId }) => {
      const tareas = [queryClient.invalidateQueries({ queryKey: personalKeys.listas() })]
      if (sesionActualId && personalId === sesionActualId) {
        tareas.push(queryClient.invalidateQueries({ queryKey: sesionKeys.all }))
      }
      await Promise.all(tareas)
    },
  })
}

/** Mutación con código del autenticador: silenciosa y `gcTime: 0` para no retener el código en caché. */
export function useDarDeBajaPersonal() {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { silent: true },
    gcTime: 0,
    mutationFn: ({ personalId, datos }: { personalId: string; datos: DatosBajaPersonal }) =>
      darDeBajaPersonal(personalId, datos),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: personalKeys.listas() })
    },
  })
}
