import { isConnectedApiRoute } from '@/lib/api/connected-routes'
import { registerMockHandlers, setRealBackendRoutes, type MockHandler } from '@/lib/api/http/mock-transport'

import { manejadoresSesion } from './sesion'

/**
 * Datos de prueba de lo que el sistema interno todavía no conecta con el API. Cada archivo de esta carpeta exporta
 * sus manejadores. Al conectar una ruta, se agrega a `src/lib/api/connected-routes.ts` (desde entonces va al API y
 * su sección pierde el matraz) y se borra su manejador.
 */
const handlers: MockHandler[] = [...manejadoresSesion]

export function registerMocks() {
  registerMockHandlers(handlers)
  setRealBackendRoutes(isConnectedApiRoute)
}
