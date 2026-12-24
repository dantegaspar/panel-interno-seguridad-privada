import { z } from 'zod'

/** Prefijo común de los `type` del API: `urn:seguridad-privada:problema:<slug>`. */
export const PROBLEM_TYPE_PREFIX = 'urn:seguridad-privada:problema:'

/**
 * Los 167 `type` que documenta el contrato del API, en los ejemplos de sus respuestas o en su descripción
 * («(`type`: `…`)»). Van por área para que sea fácil ver qué agregó cada especificación del API.
 */
export const DOCUMENTED_PROBLEM_SLUGS = [
  // Generales y sesión del panel.
  'credenciales-invalidas',
  'codigo-invalido',
  'preautenticacion-requerida',
  'no-autenticado',
  'sesion-expirada',
  'no-encontrado',
  'conflicto',
  'doble-factor-activo',
  'doble-factor-sin-alta',
  'restablecimiento-propio',
  'validacion',
  'cuenta-bloqueada',
  'demasiadas-solicitudes',
  'solicitud-invalida',
  'demasiado-grande',
  'error-interno',
  'formato-no-admitido',
  'credenciales-duplicadas',
  // Sesión de las apps (teléfono y dispositivos): el panel no la usa, pero el contrato la documenta.
  'demasiados-codigos',
  'sms-no-disponible',
  'dispositivos-al-maximo',
  'llave-registrada',
  'solo-desde-app',
  'solo-desde-telefono',
  // Residentes, invitaciones de registro y administradores (spec 004).
  'ya-es-residente',
  'nombre-verificado',
  'estado-no-permite',
  'comprobante-solo-propietario',
  'invitacion-vivienda-dada-de-baja',
  'ultimo-administrador',
  'baja-propia',
  'administra-otros-fraccionamientos',
  'precarga-por-aceptar',
  'cuenta-anonimizada',
  'titular-vigente',
  'propietario-vigente',
  'propietario-no-aceptado',
  'comprobante-requerido',
  'comprobante-no-encontrado',
  'residente-no-encontrado',
  'vivienda-dada-de-baja',
  // Vehículos, tags, reportes y coincidencias (spec 005).
  'placa-repetida',
  'epc-repetido',
  'epc-reportado',
  'tag-revocado',
  'tag-cambiado',
  'maximo-de-tags',
  'tope-de-tags-del-vehiculo',
  'vehiculo-con-tag',
  'vehiculo-dado-de-baja',
  'coincidencia-decidida',
  // Accesos, excepciones y casetas (spec 006).
  'acceso-terminado',
  'acceso-ya-respondido',
  'acceso-de-otra-caseta',
  'acceso-detenido',
  'acceso-no-autorizado',
  'acceso-repetido',
  'apertura-con-otros-datos',
  'carril-sin-controlador',
  'etapa-no-permitida',
  'excepcion-con-otros-datos',
  'excepcion-decidida',
  'excepcion-pendiente',
  'excepcion-vencida',
  'emergencia-terminada',
  'no-es-emergencia',
  'no-autoriza-visitas',
  'solicitud-terminada',
  'sin-turno',
  'sin-permiso-lista-restringida',
  // Invitaciones, códigos y permisos de obra (spec 007).
  'codigo-no-reconocido',
  'codigo-no-vale',
  'comercio-fuera-de-horario',
  'permiso-fuera-de-horario',
  'permiso-no-vigente',
  'permiso-de-obra-decidido',
  'permiso-de-obra-sin-aprobar',
  'permiso-de-obra-sin-solicitante-vigente',
  'permiso-de-obra-terminado',
  // Paquete de la caseta, tablets y controladores (specs 008, 010 y 011).
  'demasiadas-entregas',
  'tablet-sin-activar',
  'version-adelantada',
  'controlador-revocado',
  'certificado-invalido',
  'codigo-vinculacion-invalido',
  'sin-vinculacion-pendiente',
  'documento-no-encontrado',
  // Alertas de pánico y tablet de la caseta (contrato del 14 de diciembre).
  'alerta-cerrada',
  'alerta-de-otra-cuenta',
  'alerta-sin-confirmar',
  'alerta-ya-confirmada',
  'demasiadas-alertas',
  'sin-vivienda-activa',
  // Aperturas desde el panel y controladores de la pluma.
  'apertura-desde-panel-desactivada',
  'caseta-sin-conexion',
  'limite-de-aperturas',
  'pluma-recien-abierta',
  'orden-no-valida',
  'paquete-desactualizado',
  'certificado-vigente',
  // Residentes en la app, familia e invitaciones.
  'baja-solo-por-administracion',
  'no-administra-familia',
  'estancia-traslapada',
  'no-puede-invitar',
  'codigo-no-vigente',
  'invitacion-no-valida',
  'evento-lleno',
  'evento-terminado',
  'demasiados-registros',
  'registros-en-curso',
  // Solicitudes de restricción de una vivienda (contrato del 15 de diciembre).
  'tope-de-solicitudes-pendientes',
  // Vehículos y tags.
  'no-reporta-tags',
  'no-ve-vehiculos',
  // Bitácora, fotos, llave de códigos, restricciones, permisos de obra y firma.
  'exportacion-demasiado-grande',
  'sin-acceso-a-bitacora',
  'foto-eliminada',
  'foto-ya-registrada',
  'restriccion-retirada',
  'restriccion-sin-aprobar',
  'solo-el-propietario-pide-obra',
  'firma-requerida',
  // Lo que quedó para revisión tras registrarse sin conexión.
  'pendiente-ya-revisado',
  // Sistema interno de la empresa (spec 015).
  'papel-sin-permiso',
  'administrador-no-encontrado',
  'alta-sin-ficha',
  'cliente-rfc-repetido',
  'baja-cliente-sin-terminar',
  'baja-sin-cerrar-sesiones',
  'cuenta-del-personal',
  'enlace-reenviado-hace-poco',
  // Lo demás que agregó el contrato del 22 de diciembre: el panel no lo usa, pero el contrato lo documenta.
  'alerta-abierta',
  'carril-con-senales',
  'cuenta-con-otro-papel',
  'demasiados-mensajes',
  'descanso-abierto',
  'descanso-repetido',
  'estancia-vencida',
  'familiares-por-confirmar',
  'hora-antes-del-codigo',
  'invitacion-no-vigente',
  'mensaje-con-otros-datos',
  'residente-dado-de-baja',
  'sin-descanso-abierto',
  'tablet-revocada',
  'telefono-ocupado',
  // Lo demás que agregó el contrato del 23 de diciembre.
  'aviso-con-otros-datos',
  'aviso-ya-respondido',
  'centinela-dado-de-baja',
  'centinela-no-disponible',
  'centinela-ocupado',
  'demasiadas-evidencias',
  'dictamen-ya-registrado',
  'evidencia-eliminada',
  'evidencia-repetida',
  'modo-vacaciones-encimado',
  'modo-vacaciones-no-vigente',
  'no-pide-servicios',
  'paso-no-permitido',
  'servicio-cancelado',
  'servicio-de-otro-turno',
  'servicio-no-admite-avisos',
  'servicio-sin-dictamen',
  'servicio-sin-empezar',
  'servicio-terminado',
  'servicio-ya-en-camino',
  'tope-de-personas-autorizadas',
  'vivienda-sin-ubicacion',
] as const

/** Los 3 que el API devuelve en la práctica y su contrato no documenta. */
export const RUNTIME_PROBLEM_SLUGS = ['prohibido', 'metodo-no-permitido', 'no-disponible'] as const

export type ProblemSlug = (typeof DOCUMENTED_PROBLEM_SLUGS)[number] | (typeof RUNTIME_PROBLEM_SLUGS)[number]

/** Todos los nombres del catálogo, para reconocer un `type` sin recorrer las listas. */
const KNOWN_SLUGS: ReadonlySet<string> = new Set([...DOCUMENTED_PROBLEM_SLUGS, ...RUNTIME_PROBLEM_SLUGS])

/**
 * Problema RFC 9457. Todos los miembros son opcionales y se conservan las extensiones; un `errores` mal
 * formado se descarta sin perder lo demás.
 */
const problemSchema = z.looseObject({
  type: z.string().default('about:blank'),
  title: z.string().optional(),
  status: z.number().int().optional(),
  detail: z.string().optional(),
  instance: z.string().optional(),
  errores: z
    .array(z.object({ campo: z.string(), mensaje: z.string() }))
    .optional()
    .catch(undefined),
})

/**
 * Lo que el API mandó, sin garantías más allá de su forma: quien lo consume lee solo los miembros conocidos
 * (las extensiones no se registran ni se muestran) y nunca usa `type` o `instance` como destino de una
 * navegación.
 */
export type Problem = z.infer<typeof problemSchema>

/** Una falla de validación del API: el `campo` (con puntos si es anidado) y su `mensaje`. */
export type FieldViolation = NonNullable<Problem['errores']>[number]

/** Lee el cuerpo de una respuesta de error como problema; si no lo es, devuelve `undefined`. Nunca lanza. */
export function parseProblem(body: string): Problem | undefined {
  let json: unknown
  try {
    json = JSON.parse(body)
  } catch {
    return undefined
  }
  const result = problemSchema.safeParse(json)
  return result.success ? result.data : undefined
}

function isProblemSlug(value: string): value is ProblemSlug {
  return KNOWN_SLUGS.has(value)
}

/** El nombre corto del `type` si es de este API y está en el catálogo; `desconocido` en cualquier otro caso. */
export function slugOf(problem: Problem | undefined): ProblemSlug | 'desconocido' {
  const type = problem?.type
  if (!type?.startsWith(PROBLEM_TYPE_PREFIX)) return 'desconocido'
  const slug = type.slice(PROBLEM_TYPE_PREFIX.length)
  return isProblemSlug(slug) ? slug : 'desconocido'
}

/** Espera en segundos enteros (`Retry-After: 120`); rechaza `12.5` y `-5` a propósito. */
const SECONDS_PATTERN = /^\d+$/

/**
 * Fecha HTTP en su formato actual (IMF-fixdate): `Tue, 01 Dec 2026 12:00:00 GMT`. Los formatos obsoletos no se
 * aceptan: `Date.parse` leería como fecha cualquier texto con un número, como `texto 5`.
 */
const HTTP_DATE_PATTERN = /^[A-Za-z]{3}, \d{2} [A-Za-z]{3} \d{4} \d{2}:\d{2}:\d{2} GMT$/

/** Tope de la espera que se acepta (24 h): un valor absurdo no debe desbordar un temporizador ni la pantalla. */
const MAX_RETRY_AFTER_SECONDS = 24 * 60 * 60

/**
 * Segundos de espera de `Retry-After`, que puede venir en segundos o como fecha HTTP. Devuelve `undefined`
 * si no viene o no se entiende; una fecha que ya pasó da `0` y nada pasa de 24 horas.
 */
export function parseRetryAfter(value: string | undefined, now: number = Date.now()): number | undefined {
  const text = value?.trim()
  if (!text) return undefined
  if (SECONDS_PATTERN.test(text)) return Math.min(Number(text), MAX_RETRY_AFTER_SECONDS)
  if (!HTTP_DATE_PATTERN.test(text)) return undefined
  const date = Date.parse(text)
  if (Number.isNaN(date)) return undefined
  return Math.min(Math.max(0, Math.ceil((date - now) / 1000)), MAX_RETRY_AFTER_SECONDS)
}
