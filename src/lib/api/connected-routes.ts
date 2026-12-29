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
  { path: '/empresa/fraccionamientos/{fraccionamientoId}', methods: ['GET', 'PATCH'] },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/administradores', methods: ['POST'] },
  {
    path: '/empresa/fraccionamientos/{fraccionamientoId}/administradores/{administradorId}/baja',
    methods: ['POST'],
  },
  { path: '/empresa/acciones', methods: ['GET'] },
  { path: '/empresa/clientes', methods: ['GET', 'POST'] },
  { path: '/empresa/clientes/{clienteId}', methods: ['GET', 'PATCH'] },
  { path: '/empresa/clientes/{clienteId}/contratos', methods: ['GET', 'POST'] },
  { path: '/empresa/clientes/{clienteId}/baja', methods: ['POST'] },
  { path: '/empresa/clientes/{clienteId}/reactivacion', methods: ['POST'] },
  { path: '/empresa/contratos/{contratoId}', methods: ['PATCH'] },
  { path: '/empresa/contratos/{contratoId}/fraccionamientos', methods: ['POST'] },
  { path: '/empresa/planes', methods: ['GET', 'POST'] },
  { path: '/empresa/planes/{planId}', methods: ['PATCH'] },
  { path: '/empresa/paquetes', methods: ['GET', 'POST'] },
  { path: '/empresa/paquetes/{paqueteId}', methods: ['PATCH'] },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/baja', methods: ['POST'] },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/reactivacion', methods: ['POST'] },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/cambio-contrato', methods: ['POST'] },
  {
    path: '/empresa/fraccionamientos/{fraccionamientoId}/administradores/{administradorId}/doble-factor/restablecimiento',
    methods: ['POST'],
  },
  {
    path: '/empresa/fraccionamientos/{fraccionamientoId}/administradores/{administradorId}/enlace-contrasena',
    methods: ['POST'],
  },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/residentes/busqueda', methods: ['POST'] },
  {
    path: '/empresa/fraccionamientos/{fraccionamientoId}/residentes/{residenteId}/cierre-sesiones',
    methods: ['POST'],
  },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/casetas', methods: ['GET', 'POST'] },
  {
    path: '/empresa/fraccionamientos/{fraccionamientoId}/casetas/{casetaId}/controladores',
    methods: ['POST'],
  },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/casetas/{casetaId}/carriles', methods: ['POST'] },
  {
    path: '/empresa/fraccionamientos/{fraccionamientoId}/carriles/{carrilId}/lectores-tags',
    methods: ['POST'],
  },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/tablets/codigo-vinculacion', methods: ['POST'] },
  {
    path: '/empresa/fraccionamientos/{fraccionamientoId}/controladores/{controladorId}/codigo-vinculacion',
    methods: ['POST'],
  },
  {
    path: '/empresa/fraccionamientos/{fraccionamientoId}/controladores/{controladorId}/certificado/confirmacion',
    methods: ['POST'],
  },
  {
    path: '/empresa/fraccionamientos/{fraccionamientoId}/controladores/{controladorId}/certificado/retiro',
    methods: ['POST'],
  },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/equipos', methods: ['GET'] },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/equipos/{equipoId}/desconexion', methods: ['POST'] },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/centinelas', methods: ['GET', 'POST'] },
  {
    path: '/empresa/fraccionamientos/{fraccionamientoId}/centinelas/{centinelaId}/baja',
    methods: ['POST'],
  },
  { path: '/empresa/guardias', methods: ['GET', 'POST'] },
  { path: '/empresa/guardias/{guardiaEmpresaId}', methods: ['GET', 'PATCH'] },
  { path: '/empresa/guardias/{guardiaEmpresaId}/baja', methods: ['POST'] },
  { path: '/empresa/guardias/{guardiaEmpresaId}/asignaciones', methods: ['POST'] },
  { path: '/empresa/guardias/{guardiaEmpresaId}/asignaciones/{asignacionId}/fin', methods: ['POST'] },
  { path: '/empresa/guardias/{guardiaEmpresaId}/enlace', methods: ['POST'] },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/guardias', methods: ['GET'] },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/guardias/{guardiaId}', methods: ['GET'] },
  {
    path: '/empresa/fraccionamientos/{fraccionamientoId}/guardias/{guardiaId}/restablecer-pin',
    methods: ['POST'],
  },
  { path: '/empresa/equipos', methods: ['GET', 'POST'] },
  { path: '/empresa/equipos/{equipoId}', methods: ['GET', 'PATCH'] },
  { path: '/empresa/equipos/{equipoId}/movimientos', methods: ['GET'] },
  { path: '/empresa/equipos/{equipoId}/asignacion', methods: ['POST'] },
  { path: '/empresa/equipos/{equipoId}/devolucion', methods: ['POST'] },
  { path: '/empresa/equipos/{equipoId}/reparacion', methods: ['POST'] },
  { path: '/empresa/equipos/{equipoId}/perdida', methods: ['POST'] },
  { path: '/empresa/equipos/{equipoId}/baja', methods: ['POST'] },
  { path: '/empresa/estado-equipo', methods: ['GET'] },
  { path: '/empresa/reportes-equipo', methods: ['GET'] },
  { path: '/empresa/lotes-tags', methods: ['GET', 'POST'] },
  { path: '/empresa/lotes-tags/{loteTagsId}/entregas', methods: ['GET', 'POST'] },
  { path: '/empresa/retiros-guardia', methods: ['GET'] },
  { path: '/empresa/ordenes-servicio', methods: ['GET', 'POST'] },
  { path: '/empresa/ordenes-servicio/{ordenServicioId}/cierre', methods: ['POST'] },
  { path: '/empresa/ordenes-servicio/{ordenServicioId}/cancelacion', methods: ['POST'] },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/levantamientos', methods: ['GET', 'POST'] },
  { path: '/empresa/asistencia', methods: ['GET'] },
  { path: '/empresa/limites-jornada/{anio}', methods: ['GET', 'PUT'] },
  { path: '/empresa/fraccionamientos/{fraccionamientoId}/cobertura', methods: ['GET'] },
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
