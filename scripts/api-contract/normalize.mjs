/**
 * Funciones puras que preparan el OpenAPI del API para versionarlo en `contracts/api/` y para generar los
 * tipos del panel.
 *
 * No leen ni escriben archivos: de eso se encarga `scripts/api-contract.mjs`. Ninguna modifica el
 * documento que recibe.
 */

/** Prefijo que el API pone a todas sus rutas; el `baseUrl` del panel ya lo incluye. */
const API_PATH_PREFIX = '/api/v1'

/** Métodos HTTP que OpenAPI admite en un item de ruta. */
export const HTTP_METHODS = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace']

/**
 * Forma de los `type` de problema del API. Son los únicos ejemplos que se conservan: su forma completa
 * (`urn:seguridad-privada:problema:…`) solo aparece en ellos; las descripciones del contrato los citan
 * en forma corta.
 */
export const PROBLEM_TYPE_PATTERN = /^urn:seguridad-privada:problema:[a-z-]+$/

/**
 * Lo que el guardia busca en las cadenas del contrato. Ningún patrón lleva la bandera `g`: así `test` no
 * arrastra estado de una cadena a la siguiente.
 */
const SENSITIVE_PATTERNS = [
  { kind: 'correo', pattern: /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}/ },
  { kind: 'otpauth', pattern: /otpauth:\/\/\S*secret=/i },
  { kind: 'base32', pattern: /\b[A-Z2-7]{16,}\b/ },
]

/** Rutas JSON de las cadenas que son una referencia. */
const REFERENCE_PATH_PATTERN = /\/(\$ref|discriminator\/mapping\/[^/]+)$/

function isExampleKey(key) {
  return key === 'example' || key === 'examples'
}

function isProblemType(value) {
  return typeof value === 'string' && PROBLEM_TYPE_PATTERN.test(value)
}

/**
 * Copia del documento sin `example` ni `examples`, salvo los `type` de problema.
 *
 * @remarks
 * El API declara contraseñas, correos de la semilla y secretos TOTP como ejemplos de sus DTO. Una
 * contraseña no se distingue de otro texto con un patrón, así que se quitan todos los ejemplos y solo se
 * conservan las cadenas con forma de `type` de problema. Toda clave llamada `example` o `examples` cuenta
 * como ejemplo, sin importar el nivel; el API no tiene ninguna propiedad con ese nombre.
 *
 * @returns El documento limpio y cuántos ejemplos se quitaron y cuántos se conservaron.
 */
export function removeExamples(document) {
  let removed = 0
  let kept = 0

  function clean(node) {
    if (Array.isArray(node)) return node.map(clean)
    if (node === null || typeof node !== 'object') return node

    const copy = {}
    for (const [key, value] of Object.entries(node)) {
      if (!isExampleKey(key)) {
        copy[key] = clean(value)
      } else if (isProblemType(value)) {
        copy[key] = value
        kept += 1
      } else {
        removed += 1
      }
    }
    return copy
  }

  return { document: clean(document), removed, kept }
}

/**
 * Rutas JSON (RFC 6901) de las cadenas que parecen un correo, una URI `otpauth://` con `secret=` o un
 * secreto base32 de 16 caracteres o más.
 *
 * @remarks
 * Nunca devuelve el valor encontrado: así el resultado se puede imprimir sin filtrar un secreto.
 *
 * @returns Una entrada por cadena y tipo de hallazgo, con la ruta y el tipo.
 */
export function findSensitiveValues(document) {
  const findings = []
  visitStrings(document, ({ value, path }) => {
    for (const { kind, pattern } of SENSITIVE_PATTERNS) {
      if (pattern.test(value)) findings.push({ path, kind })
    }
  })
  return findings
}

/** Llama a `onString` con cada cadena del documento y su ruta JSON (RFC 6901). */
function visitStrings(document, onString) {
  function visit(node, path) {
    if (typeof node === 'string') {
      onString({ value: node, path })
    } else if (Array.isArray(node)) {
      node.forEach((item, index) => visit(item, `${path}/${index}`))
    } else if (node !== null && typeof node === 'object') {
      for (const [key, value] of Object.entries(node)) visit(value, `${path}/${escapePointerToken(key)}`)
    }
  }

  visit(document, '')
}

/** `~` y `/` son los únicos caracteres que RFC 6901 pide escapar dentro de una clave. */
function escapePointerToken(key) {
  return key.replaceAll('~', '~0').replaceAll('/', '~1')
}

/**
 * Falla si alguna referencia (un `$ref` o un valor de `discriminator.mapping`) apunta fuera del documento.
 * `openapi-typescript` la resolvería, leyendo un archivo de la máquina o pidiendo una URL, y ese contenido
 * acabaría en los archivos versionados sin pasar por el guardia.
 *
 * @throws Con las rutas JSON de las referencias, nunca su valor.
 */
function assertLocalReferences(document) {
  const external = []
  visitStrings(document, ({ value, path }) => {
    if (REFERENCE_PATH_PATTERN.test(path) && !value.startsWith('#/')) external.push(`  ${path}`)
  })
  if (external.length > 0) {
    throw new Error(
      `El contrato trae referencias fuera del documento (solo se muestran las rutas JSON):\n${external.join('\n')}`,
    )
  }
}

/**
 * Prepara el documento para versionarlo: quita los ejemplos y después pasa por lo que queda el
 * «guardia», que es `findSensitiveValues`.
 *
 * @returns Lo mismo que `removeExamples`: el documento limpio, los ejemplos quitados y los conservados.
 * @throws Si hay una referencia fuera del documento o queda algo sensible. El mensaje lista las rutas JSON (y el
 * tipo de hallazgo), nunca el valor.
 */
export function prepareForVersioning(document) {
  const result = removeExamples(document)
  assertLocalReferences(result.document)
  const findings = findSensitiveValues(result.document)
  if (findings.length > 0) {
    const lines = findings.map(({ path, kind }) => `  ${path} (${kind})`)
    throw new Error(
      `El contrato trae valores sensibles (solo se muestran las rutas JSON):\n${lines.join('\n')}`,
    )
  }
  return result
}

/**
 * Lo que necesita `openapi-typescript` para generar los tipos del panel.
 *
 * @remarks
 * - Quita `/api/v1` de cada ruta: el `baseUrl` del cliente ya lo lleva y las entidades llaman, por ejemplo,
 *   `/fraccionamientos/{fraccionamientoId}/…`. Falla si alguna ruta no lo trae (por ejemplo, una `/api/v2`
 *   futura), porque entonces el `baseUrl` ya no serviría para todas.
 * - Agrega `type: 'string'` a los parámetros que solo declaran `format: uuid`, porque el API no publica su
 *   `type` y sin él el tipo generado es `unknown`. Revisa los `parameters` del item de ruta y los de cada
 *   método.
 *
 * @returns El documento normalizado y cuántos parámetros se parcharon.
 * @throws Si una ruta no empieza con `/api/v1/` (el mensaje la nombra) o si hay un `$ref` fuera del
 * documento.
 */
export function normalizeForTypes(document) {
  assertLocalReferences(document)
  // `structuredClone` es global de Node; el lint de scripts no lo declara, de ahí `globalThis`.
  const copy = globalThis.structuredClone(document)
  let patchedParameters = 0

  function patchUuidParameters(parameters = []) {
    for (const { schema } of parameters) {
      if (schema?.format === 'uuid' && schema.type === undefined) {
        schema.type = 'string'
        patchedParameters += 1
      }
    }
  }

  const paths = {}
  for (const [path, pathItem] of Object.entries(copy.paths)) {
    if (!path.startsWith(`${API_PATH_PREFIX}/`)) {
      throw new Error(
        `La ruta ${path} no empieza con ${API_PATH_PREFIX}/: el baseUrl del panel ya no sirve para todo el contrato.`,
      )
    }
    patchUuidParameters(pathItem.parameters)
    for (const method of HTTP_METHODS) patchUuidParameters(pathItem[method]?.parameters)
    paths[path.slice(API_PATH_PREFIX.length)] = pathItem
  }
  copy.paths = paths

  return { document: copy, patchedParameters }
}
