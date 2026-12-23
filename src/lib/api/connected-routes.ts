import type { paths as ApiPaths } from '@/types/api'

import type { HttpMethod } from './http/http-transport'

/** Una ruta que el API publica: solo estas se pueden dar por conectadas. */
type ApiRoute = keyof ApiPaths

/**
 * Una ruta por la que pregunta una pantalla. Al proponer una en `contracts/openapi.yaml`, se le suma
 * `keyof ProposedPaths`; vacío, ese tipo aceptaría cualquier texto.
 */
export type ContractRoute = ApiRoute

/** Decide por método y ruta, esta sin el prefijo del API ni la query. */
export type RouteCriterion = (method: HttpMethod, path: string) => boolean

/**
 * Lo que el sistema interno ya conectó con el API. Cada ruta entra en el commit en que su pantalla deja los
 * datos de prueba.
 */
export const CONNECTED_API_ROUTES: readonly { path: ApiRoute; methods: readonly HttpMethod[] }[] = [
  { path: '/empresa/sesion', methods: ['GET', 'DELETE'] },
  { path: '/empresa/sesion/csrf', methods: ['GET'] },
  { path: '/empresa/sesion/ingresar', methods: ['POST'] },
  { path: '/empresa/sesion/verificar', methods: ['POST'] },
  { path: '/empresa/sesion/doble-factor/alta', methods: ['POST'] },
  { path: '/empresa/sesion/doble-factor/confirmacion', methods: ['POST'] },
  { path: '/empresa/sesion/contrasena/olvido', methods: ['POST'] },
  { path: '/empresa/sesion/contrasena/definir', methods: ['POST'] },
  { path: '/empresa/personal', methods: ['GET', 'POST'] },
  { path: '/empresa/personal/{personalId}/papeles', methods: ['PUT'] },
  { path: '/empresa/personal/{personalId}/baja', methods: ['POST'] },
  { path: '/empresa/fraccionamientos', methods: ['GET'] },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}', methods: ['GET'] },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/administradores', methods: ['POST'] },
  {
    path: '/empresa/fraccionamientos/{fraccionamientoId}/administradores/{administradorId}/baja',
    methods: ['POST'],
  },
]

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
