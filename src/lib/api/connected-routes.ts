import type { paths as ApiPaths } from '@/types/api'
import type { paths as ProposedPaths } from '@/types/schema'

import type { HttpMethod } from './http/http-transport'

/** Una ruta que el API publica: solo estas se pueden dar por conectadas. */
type ApiRoute = keyof ApiPaths

/** Una ruta de cualquiera de los dos contratos: las pantallas también preguntan por lo que el API aún no publica. */
export type ContractRoute = keyof ApiPaths | keyof ProposedPaths

/** Decide por método y ruta, esta sin el prefijo del API ni la query. */
export type RouteCriterion = (method: HttpMethod, path: string) => boolean

/**
 * Lo que el sistema interno ya conectó con el API. Cada ruta entra en el commit en que su pantalla deja los
 * datos de prueba; empieza vacía porque el API todavía no publica las rutas `/empresa`.
 */
export const CONNECTED_API_ROUTES: readonly { path: ApiRoute; methods: readonly HttpMethod[] }[] = []

const CONNECTED_PATTERNS = CONNECTED_API_ROUTES.map(({ path, methods }) => ({
  pattern: new RegExp(`^${path.replace(/\{[^}]+\}/g, '[^/]+')}$`),
  methods,
}))

/**
 * @param path - Ruta sin el prefijo del API ni la query: concreta (`/fraccionamientos/f1/casetas/c1`) o la
 * plantilla del contrato. Cada `{param}` de la lista acepta un segmento.
 */
export function isConnectedApiRoute(method: HttpMethod, path: string): boolean {
  return CONNECTED_PATTERNS.some(({ pattern, methods }) => methods.includes(method) && pattern.test(path))
}

/**
 * ¿Responde esta ruta con datos de prueba? Lo que el panel todavía no conecta lo responde el backend simulado
 * de `src/mocks` en el navegador, y su sección lleva el ícono de laboratorio. Lo conectado va siempre al API.
 */
export function isRouteSimulated(method: HttpMethod, path: ContractRoute): boolean {
  return !isConnectedApiRoute(method, path)
}
