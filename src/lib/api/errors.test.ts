import { describe, expect, it } from 'vitest'

import { i18n } from '@/lib/i18n'
import { createApiError, createZodError } from '@/lib/testing/problems'

import { classifyError, getErrorMessage, isNotFound, type ErrorKind } from './errors'
import { ApiError } from './http/api-error'
import { NetworkError } from './http/http-transport'
import { DOCUMENTED_PROBLEM_SLUGS, RUNTIME_PROBLEM_SLUGS, type ProblemSlug } from './http/problem'

const GENERICO = 'Ocurrió un error. Intente de nuevo.'
const SIN_CONEXION = 'No se pudo conectar. Revise su conexión a internet e intente de nuevo.'
const SOLICITUD_INVALIDA = 'No se pudo completar la acción. Recargue la página e intente de nuevo.'

/** Los `type` que el panel explica con su propio texto: slug, estado típico y lo que se espera ver. */
const CON_TEXTO_PROPIO: [slug: ProblemSlug, status: number, texto: string][] = [
  ['no-autenticado', 401, 'Sesión finalizada. Inicie sesión de nuevo.'],
  ['sesion-expirada', 403, 'Su sesión venció. Recargue la página e intente de nuevo.'],
  ['prohibido', 403, 'No tiene permiso para hacer esto.'],
  ['papel-sin-permiso', 403, 'No tiene permiso para hacer esto.'],
  ['no-encontrado', 404, 'Registro no encontrado. Pudo haberse dado de baja; recargue la página.'],
  ['solicitud-invalida', 400, SOLICITUD_INVALIDA],
  ['metodo-no-permitido', 405, SOLICITUD_INVALIDA],
  [
    'demasiado-grande',
    413,
    'El envío excede el tamaño permitido. Si es un archivo, seleccione uno de menor tamaño.',
  ],
  ['error-interno', 500, 'Ocurrió un error en el sistema. Intente de nuevo en unos minutos.'],
  [
    'no-disponible',
    503,
    'El sistema está fuera de servicio por el momento. Intente de nuevo en unos minutos.',
  ],
]

/** Los `type` cuyo `detail` ya viene en español propio del API y es el que se muestra. */
const CON_DETAIL_DEL_API: ProblemSlug[] = [
  'validacion',
  'conflicto',
  'doble-factor-activo',
  'doble-factor-sin-alta',
  'restablecimiento-propio',
  'credenciales-invalidas',
  'codigo-invalido',
  'preautenticacion-requerida',
  'formato-no-admitido',
  'credenciales-duplicadas',
  'demasiados-codigos',
  'sms-no-disponible',
  'dispositivos-al-maximo',
  'llave-registrada',
  'solo-desde-app',
  'solo-desde-telefono',
  'ya-es-residente',
  'nombre-verificado',
  'estado-no-permite',
  'comprobante-solo-propietario',
  'invitacion-vivienda-dada-de-baja',
  'ultimo-administrador',
  'baja-propia',
  'evento-lleno',
  'evento-terminado',
  'demasiados-registros',
  'registros-en-curso',
  'pendiente-ya-revisado',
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
  'placa-repetida',
  'epc-repetido',
  'epc-reportado',
  'tag-revocado',
  'tag-cambiado',
  'maximo-de-tags',
  'tope-de-tags-del-vehiculo',
  'tope-de-solicitudes-pendientes',
  'vehiculo-con-tag',
  'vehiculo-dado-de-baja',
  'coincidencia-decidida',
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
  'codigo-no-reconocido',
  'codigo-no-vale',
  'comercio-fuera-de-horario',
  'permiso-fuera-de-horario',
  'permiso-no-vigente',
  'permiso-de-obra-decidido',
  'permiso-de-obra-sin-aprobar',
  'permiso-de-obra-sin-solicitante-vigente',
  'permiso-de-obra-terminado',
  'demasiadas-entregas',
  'tablet-sin-activar',
  'version-adelantada',
  'paquete-desactualizado',
  'controlador-revocado',
  'certificado-invalido',
  'codigo-vinculacion-invalido',
  'sin-vinculacion-pendiente',
  'documento-no-encontrado',
  'alerta-cerrada',
  'alerta-de-otra-cuenta',
  'alerta-sin-confirmar',
  'alerta-ya-confirmada',
  'demasiadas-alertas',
  'sin-vivienda-activa',
  'apertura-desde-panel-desactivada',
  'caseta-sin-conexion',
  'limite-de-aperturas',
  'pluma-recien-abierta',
  'certificado-vigente',
  'baja-solo-por-administracion',
  'no-administra-familia',
  'estancia-traslapada',
  'no-puede-invitar',
  'codigo-no-vigente',
  'invitacion-no-valida',
  'no-reporta-tags',
  'no-ve-vehiculos',
  'exportacion-demasiado-grande',
  'sin-acceso-a-bitacora',
  'foto-eliminada',
  'foto-ya-registrada',
  'restriccion-retirada',
  'restriccion-sin-aprobar',
  'solo-el-propietario-pide-obra',
  'firma-requerida',
  'orden-no-valida',
  'administrador-no-encontrado',
  'alta-sin-ficha',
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
  'aviso-con-otros-datos',
  'aviso-ya-respondido',
  'baja-cliente-sin-terminar',
  'baja-sin-cerrar-sesiones',
  'centinela-dado-de-baja',
  'centinela-no-disponible',
  'centinela-ocupado',
  'cliente-rfc-repetido',
  'cuenta-del-personal',
  'demasiadas-evidencias',
  'dictamen-ya-registrado',
  'enlace-reenviado-hace-poco',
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
]

/** Los que explican cuánto esperar. */
const CON_ESPERA: ProblemSlug[] = ['cuenta-bloqueada', 'demasiadas-solicitudes']

describe('classifyError', () => {
  it.each<[ErrorKind, string, unknown]>([
    ['network', 'sin conexión', new NetworkError()],
    ['invalid-response', 'una respuesta que no pasa Zod', createZodError()],
    ['invalid-response', 'una página HTML con un 200', new ApiError(200, { type: 'about:blank' })],
    ['server', 'un 503 con `type` del catálogo', createApiError(503, 'no-disponible')],
    ['server', 'un 503 sin `type`', new ApiError(503)],
    ['api', 'un 409 con `type` del catálogo', createApiError(409, 'conflicto')],
    ['unrecognized', 'un 403 `about:blank`', new ApiError(403, { type: 'about:blank' })],
    [
      'unrecognized',
      'un 400 con el `type` comodín del API',
      new ApiError(400, { type: 'urn:seguridad-privada:problema:error' }),
    ],
    ['unknown', 'un Error cualquiera', new Error('falla')],
    ['unknown', 'nada', undefined],
  ])('%s: %s', (clase, _caso, error) => {
    expect(classifyError(error)).toBe(clase)
  })
})

describe('isNotFound', () => {
  it('solo lo es el 404 `no-encontrado` del API', () => {
    expect(isNotFound(createApiError(404, 'no-encontrado'))).toBe(true)
    expect(isNotFound(createApiError(400, 'no-encontrado'))).toBe(false)
    expect(isNotFound(new ApiError(404))).toBe(false)
    expect(isNotFound(new ApiError(404, { type: 'about:blank' }))).toBe(false)
    expect(isNotFound(createApiError(403, 'prohibido'))).toBe(false)
    expect(isNotFound(new NetworkError())).toBe(false)
  })
})

describe('getErrorMessage: errores que no son del API', () => {
  it('una petición que no llegó al servidor dice que no hay conexión, aunque se pida otro `fallback`', () => {
    expect(getErrorMessage(new NetworkError())).toBe(SIN_CONEXION)
    expect(getErrorMessage(new NetworkError(), 'No se pudo guardar')).toBe(SIN_CONEXION)
  })

  it('una respuesta que no pasa Zod dice «respuesta no válida» y no muestra el JSON de Zod', () => {
    const mensaje = getErrorMessage(createZodError(), 'No se pudo guardar')

    expect(mensaje).toBe(i18n.t('comun:estados.respuestaNoValida'))
    expect(mensaje).not.toContain('expected')
  })

  it('una página HTML con un 200 dice lo mismo que una respuesta que no pasa Zod', () => {
    const error = new ApiError(200, { type: 'about:blank', title: 'Title de quien contestó' })

    expect(getErrorMessage(error, 'No se pudo guardar')).toBe(i18n.t('comun:estados.respuestaNoValida'))
  })

  it('un Error cualquiera da el texto por omisión y no su `message`', () => {
    expect(getErrorMessage(new Error('Request failed'))).toBe(GENERICO)
  })

  it('un Error cualquiera da el `fallback` que pide quien llama', () => {
    expect(getErrorMessage(new Error('Request failed'), 'No se pudo guardar')).toBe('No se pudo guardar')
  })

  it.each([
    ['un texto', 'Network Error'],
    ['null', null],
    ['undefined', undefined],
    ['un objeto', { message: 'Network Error' }],
  ])('un valor que no es un Error (%s) da el texto por omisión', (_nombre, valor) => {
    expect(getErrorMessage(valor)).toBe(GENERICO)
  })
})

describe('getErrorMessage: fallas del servidor que no son del API', () => {
  it.each([502, 503, 504])('un %i sin problema dice que no hay conexión', (status) => {
    expect(getErrorMessage(new ApiError(status))).toBe(SIN_CONEXION)
  })

  it.each([502, 503, 504])(
    'un %i con un JSON ajeno al API (`{"message":…}`) dice que no hay conexión',
    (status) => {
      const cuerpoDeProxy = { type: 'about:blank', message: 'Bad Gateway' }

      expect(getErrorMessage(new ApiError(status, cuerpoDeProxy))).toBe(SIN_CONEXION)
    },
  )

  it('un 500 sin problema, o con un `type` que no es del API, dice que algo falló de nuestro lado', () => {
    const ajeno = new ApiError(500, { type: 'about:blank', title: 'Interno', detail: 'host-interno-7 falló' })

    expect(getErrorMessage(new ApiError(500))).toBe(
      'Ocurrió un error en el sistema. Intente de nuevo en unos minutos.',
    )
    expect(getErrorMessage(ajeno)).toBe('Ocurrió un error en el sistema. Intente de nuevo en unos minutos.')
  })

  it('un 503 con el `type` `no-disponible` del API conserva su texto propio', () => {
    expect(getErrorMessage(createApiError(503, 'no-disponible'))).toBe(
      'El sistema está fuera de servicio por el momento. Intente de nuevo en unos minutos.',
    )
  })
})

describe('getErrorMessage: un texto por cada type del API', () => {
  it.each(CON_TEXTO_PROPIO)(
    '%s se explica con el texto del panel y no con el `detail` del API',
    (slug, status, texto) => {
      const error = createApiError(status, slug, { title: 'Title del API', detail: 'Detail del API' })

      expect(getErrorMessage(error)).toBe(texto)
    },
  )

  it.each(CON_DETAIL_DEL_API)('%s muestra el `detail` del API, que ya viene en español propio', (slug) => {
    const error = createApiError(409, slug, { title: 'Title del API', detail: 'Detail del API' })

    expect(getErrorMessage(error)).toBe('Detail del API')
  })

  it('sin `detail`, un type con texto del API usa el `title`', () => {
    expect(getErrorMessage(createApiError(409, 'conflicto', { title: 'Conflicto' }))).toBe('Conflicto')
  })

  it('un `detail` vacío no gana sobre el `title`, ni dos vacíos sobre el texto por omisión', () => {
    expect(getErrorMessage(createApiError(409, 'conflicto', { title: 'Conflicto', detail: '' }))).toBe(
      'Conflicto',
    )
    expect(getErrorMessage(createApiError(409, 'conflicto', { title: '', detail: '' }))).toBe(GENERICO)
  })

  it('sin `detail` ni `title`, usa el texto por omisión o el `fallback`', () => {
    expect(getErrorMessage(createApiError(409, 'conflicto'))).toBe(GENERICO)
    expect(getErrorMessage(createApiError(409, 'conflicto'), 'No se pudo guardar')).toBe('No se pudo guardar')
  })

  it.each(['urn:otro:problema:raro', 'about:blank', 'urn:seguridad-privada:problema:error'])(
    'un rechazo con un `type` fuera del catálogo («%s») no muestra su `detail` ni su `title`',
    (type) => {
      const error = new ApiError(418, { type, title: 'Raro', detail: 'Detalle raro' })

      expect(getErrorMessage(error)).toBe(GENERICO)
      expect(getErrorMessage(error, 'No se pudo guardar')).toBe('No se pudo guardar')
    },
  )

  it('las tres tablas cubren exactamente los 170 type del API', () => {
    const clasificados = [...CON_TEXTO_PROPIO.map(([slug]) => slug), ...CON_DETAIL_DEL_API, ...CON_ESPERA]

    expect(clasificados).toHaveLength(170)
    expect(new Set(clasificados).size).toBe(170)
    expect(clasificados.toSorted()).toEqual(
      [...DOCUMENTED_PROBLEM_SLUGS, ...RUNTIME_PROBLEM_SLUGS].toSorted(),
    )
  })
})

describe('getErrorMessage: espera de los 429', () => {
  const conEspera = (slug: ProblemSlug, segundos?: number) =>
    createApiError(
      429,
      slug,
      { title: 'Title del API', detail: 'Detail del API' },
      { retryAfterSeconds: segundos },
    )

  it.each([
    [30, 'Hubo demasiados intentos seguidos. Intente de nuevo en 1 minuto.'],
    [60, 'Hubo demasiados intentos seguidos. Intente de nuevo en 1 minuto.'],
    [125, 'Hubo demasiados intentos seguidos. Intente de nuevo en 3 minutos.'],
  ])('con %i segundos de espera, redondea hacia arriba a minutos', (segundos, texto) => {
    expect(getErrorMessage(conEspera('demasiadas-solicitudes', segundos))).toBe(texto)
  })

  it('una cuenta bloqueada con espera usa el mismo mensaje de minutos', () => {
    expect(getErrorMessage(conEspera('cuenta-bloqueada', 900))).toBe(
      'Hubo demasiados intentos seguidos. Intente de nuevo en 15 minutos.',
    )
  })

  it('con cero segundos pide esperar al menos 1 minuto', () => {
    expect(getErrorMessage(conEspera('demasiadas-solicitudes', 0))).toBe(
      'Hubo demasiados intentos seguidos. Intente de nuevo en 1 minuto.',
    )
  })

  it.each(CON_ESPERA)('%s sin `Retry-After` no da un tiempo', (slug) => {
    expect(getErrorMessage(conEspera(slug))).toBe(
      'Hubo demasiados intentos seguidos. Espere un momento e intente de nuevo.',
    )
  })
})
