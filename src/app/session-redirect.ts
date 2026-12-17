import type { QueryClient } from '@tanstack/react-query'

import { sesionKeys } from '@/entities/sesion/hooks/sesion.keys'
import { sesionQueryOptions } from '@/entities/sesion/hooks/use-sesion'
import { i18n } from '@/lib/i18n'
import { useEsperaGlobal } from '@/stores/espera-global'
import { isPublicPath, returnSearchFor } from '@/utils/internal-path'

import type { AppRouter } from './router'

/**
 * Sesión perdida (otra pestaña cerró sesión o la sesión venció):
 * 1. no hace nada en una ruta pública (ahí un 401 es parte del flujo), mientras corre el cierre de sesión
 *    voluntario o si la sesión en caché ya es `null` (se cerró, o ya se atendió otro 401);
 * 2. deja la sesión en caché como `null` (al empezar la acción de la capa), porque si no, `/ingresar` regresaría al inicio con la
 *    sesión vieja;
 * 3. cubre el panel con la capa de espera global («Su sesión terminó…») desde ese momento y hasta que termina
 *    todo lo siguiente: la persona no puede seguir tocando una pantalla que ya no funciona. Esta sesión
 *    perdida manda sobre otra acción global, en curso o con error, que se cancela para que la capa sea de esta;
 * 4. va a `/ingresar?volver=<ruta actual>&sesionTerminada=true` (sin `volver` si estaba en el inicio), reemplazando la entrada del
 *    historial y sin preguntar por cambios sin guardar: sin sesión no se pueden guardar, y «seguir editando»
 *    dejaría la pantalla a la vista;
 * 5. ya fuera de la pantalla, borra las consultas que no sean la sesión y todas las mutaciones, para que no
 *    queden datos del usuario anterior. Antes de navegar no se puede: las pantallas montadas volverían a
 *    pedirlos.
 *
 * Si navegar falla, la capa lo dice con Reintentar, que repite los pasos 4 y 5. La promesa se resuelve al
 * terminar o al quedar la capa con el error. En una ruta privada fuera del shell la capa no está montada y la
 * redirección ocurre sin ella.
 */
export async function redirectToLogin(
  router: Pick<AppRouter, 'latestLocation' | 'navigate'>,
  queryClient: QueryClient,
): Promise<void> {
  const { pathname, href } = router.latestLocation
  if (isPublicPath(pathname) || !isSessionStillOpen(queryClient)) return
  const espera = useEsperaGlobal.getState()
  // Una acción global en curso o con error haría que `ejecutar` ignorara esta: la sesión perdida va primero.
  if (espera.fase !== 'inactiva') espera.cancelar()
  await espera.ejecutar(
    async () => {
      // Sincrónico, antes del primer `await`: un segundo 401 ya no ve la sesión abierta y no navega otra vez.
      queryClient.setQueryData(sesionQueryOptions.queryKey, null)
      try {
        await router.navigate({
          to: '/ingresar',
          search: { ...returnSearchFor(href), sesionTerminada: true },
          replace: true,
          ignoreBlocker: true,
        })
      } catch (error) {
        // Cancelar deja el panel como estaba: sin el `null`, el siguiente 401 vuelve a intentarlo.
        queryClient.removeQueries({ queryKey: sesionQueryOptions.queryKey, exact: true })
        throw error
      }
      queryClient.removeQueries({ predicate: (query) => query.queryKey[0] !== sesionKeys.all[0] })
      queryClient.getMutationCache().clear()
    },
    {
      procesando: i18n.t('shell:espera.sesionTerminada'),
      fallo: i18n.t('shell:espera.sesionTerminadaFallo'),
    },
  )
}

/** No consta que la sesión ya esté cerrada y nadie la está cerrando a propósito. */
function isSessionStillOpen(queryClient: QueryClient): boolean {
  if (queryClient.isMutating({ mutationKey: sesionKeys.cerrar }) > 0) return false
  // Solo `null` dice «sin sesión». `undefined` no: nadie observa la consulta de la sesión y TanStack la
  // descarta a los pocos minutos, con la sesión todavía abierta.
  return queryClient.getQueryData(sesionQueryOptions.queryKey) !== null
}
