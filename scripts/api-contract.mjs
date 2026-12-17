/**
 * Contrato del API fijado en el panel: de dónde sale, cómo se actualiza y qué se le quita.
 *
 *   node scripts/api-contract.mjs update (--file <ruta> | --url <url local>) --commit <sha> --branch <rama>
 *   node scripts/api-contract.mjs generate
 *   node scripts/api-contract.mjs check
 *
 * Se invoca con los scripts `contrato:api:*` de `package.json`.
 *
 * `update` escribe dos archivos en `contracts/api/`. La copia cruda del documento (con sus ejemplos) debe
 * quedarse fuera del repositorio: aquí solo se versiona la versión limpia.
 * - `openapi.json`: el documento del API, sin ejemplos y con las rutas tal como las publica (`/api/v1/…`).
 * - `origen.json`: de dónde salió. `commit` y `rama` son los del API; `fecha` es el día en que se fijó el
 *   contrato en el panel (no la fecha del commit del API); `fuente` es el nombre del archivo o la URL local.
 *
 * `generate` escribe `src/types/api.d.ts` a partir de esos dos archivos.
 *
 * `check` no escribe nada: revisa esos tres archivos y avisa qué operaciones de `contracts/openapi.yaml` ya
 * publica el API. Corre dentro de `pnpm verificar`. No compara con el API: para recoger sus cambios hay que
 * volver a fijar el contrato.
 */
import { error, log } from 'node:console'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, join, relative } from 'node:path'
import process from 'node:process'
import { fileURLToPath, URL } from 'node:url'
import { parseArgs } from 'node:util'

import openapiTS, { astToString } from 'openapi-typescript'
import { format, resolveConfig } from 'prettier'
import ts from 'typescript'

import { HTTP_METHODS, normalizeForTypes, prepareForVersioning } from './api-contract/normalize.mjs'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const CONTRACT_DIR = join(ROOT, 'contracts', 'api')
const CONTRACT_PATH = join(CONTRACT_DIR, 'openapi.json')
const ORIGIN_PATH = join(CONTRACT_DIR, 'origen.json')
const TYPES_PATH = join(ROOT, 'src', 'types', 'api.d.ts')
/** Los tipos que salen de `contracts/openapi.yaml`, el contrato propuesto. */
const PROPOSED_TYPES_PATH = join(ROOT, 'src', 'types', 'schema.d.ts')

/** El documento del API solo se pide a una copia local: nunca a un servidor compartido. */
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1'])
const FETCH_TIMEOUT_MS = 15_000
const UPDATE_HINT =
  'Vuelve a fijar el contrato con pnpm contrato:api:actualizar --file <ruta> --commit <sha> --branch <rama>.'
/** La forma de cada campo de `origen.json`, tal como lo escribe `update`. */
const ORIGIN_FIELD_PATTERNS = {
  commit: /^[0-9a-f]{40}$/,
  rama: /^[\w./-]+$/,
  fecha: /^\d{4}-\d{2}-\d{2}$/,
  fuente: /^[^\r\n]+$/,
}

const commands = { update, generate, check }

async function main() {
  const [name, ...args] = process.argv.slice(2)
  if (!Object.hasOwn(commands, name ?? '')) {
    throw new Error(`Orden desconocida. Órdenes disponibles: ${Object.keys(commands).join(', ')}.`)
  }
  await commands[name](args)
}

/** Fija el documento del API en `contracts/api/`, sin ejemplos y con su commit de origen. */
async function update(args) {
  const { file, url, commit, branch } = parseUpdateOptions(args)
  const { text, source } = await readSource({ file, url })

  // Si el guardia encuentra algo sensible lanza aquí, antes de escribir cualquier archivo.
  const { document, removed, kept } = prepareForVersioning(parseOpenApi(text))
  const origin = { commit, rama: branch, fecha: today(), fuente: source }

  // Se da formato a los dos antes de escribir: un fallo de Prettier no deja el contrato a medias.
  const contractText = await formatWithPrettier(JSON.stringify(document), CONTRACT_PATH, 'json')
  const originText = await formatWithPrettier(JSON.stringify(origin, null, 2), ORIGIN_PATH, 'json')
  mkdirSync(CONTRACT_DIR, { recursive: true })
  writeFileSync(CONTRACT_PATH, contractText)
  writeFileSync(ORIGIN_PATH, originText)

  log('Contrato del API fijado en contracts/api/openapi.json')
  log(`  Operaciones: ${listOperations(document).length}`)
  log(`  Ejemplos quitados: ${removed}; conservados (type de problema): ${kept}`)
  log(`  Origen: ${branch} @ ${commit} (${source})`)
}

/** Genera `src/types/api.d.ts` desde el contrato fijado. */
async function generate() {
  const { text, patchedParameters } = await buildTypes()
  writeFileSync(TYPES_PATH, text)

  log('Tipos del API generados en src/types/api.d.ts')
  if (patchedParameters === 0) {
    log(
      '  Aviso: ningún parámetro necesitó el parche de uuid. Comprueba si el API ya declara su `type`; si es así, el parche se puede quitar.',
    )
  } else {
    log(`  Parámetros uuid parchados con type: string: ${patchedParameters}`)
  }
}

/**
 * Revisa que el contrato fijado esté limpio y que `origen.json` y los tipos correspondan, y avisa qué
 * operaciones propuestas ya publica el API. No compara con el API ni escribe nada.
 *
 * @throws En la primera revisión que no pase.
 */
async function check() {
  const contract = readJson(CONTRACT_PATH)
  assertContractIsClean(contract)
  await assertTypesUpToDate()
  warnPublishedProposals(contract)
  log('Contrato del API revisado: limpio, con un origen válido y con los tipos que le corresponden.')
}

/**
 * Revisa que el contrato versionado esté como lo dejaría `update`.
 *
 * @throws Si trae referencias fuera del documento, valores sensibles o ejemplos que debían quitarse.
 */
function assertContractIsClean(contract) {
  let prepared
  try {
    // Lanza ante una referencia externa o un valor sensible.
    prepared = prepareForVersioning(contract)
  } catch (cause) {
    throw new Error(`En contracts/api/openapi.json: ${cause.message}\n${UPDATE_HINT}`, { cause })
  }
  // Un ejemplo de más no la hace lanzar, solo lo quita: por eso se cuentan aparte.
  if (prepared.removed > 0) {
    throw new Error(
      `contracts/api/openapi.json trae ejemplos que debían quitarse: ${prepared.removed}. ${UPDATE_HINT}`,
    )
  }
}

/**
 * Revisa que `src/types/api.d.ts` sea exactamente lo que hoy escribiría `generate`. De paso, `buildTypes`
 * valida `origen.json`, que va en el encabezado.
 *
 * @throws Si el archivo falta o no corresponde.
 */
async function assertTypesUpToDate() {
  const { text } = await buildTypes()
  if (!existsSync(TYPES_PATH) || readFileSync(TYPES_PATH, 'utf8') !== text) {
    throw new Error('src/types/api.d.ts no corresponde al contrato fijado: corre pnpm contrato:api:tipos.')
  }
}

/**
 * Avisa, sin fallar, qué operaciones propuestas en `contracts/openapi.yaml` ya publica el API. La fase que
 * migra cada pantalla las borra de ahí, así que la lista debe llegar a cero.
 */
function warnPublishedProposals(contract) {
  // `normalizeForTypes` quita `/api/v1`, que las rutas propuestas no llevan.
  const published = new Set(listOperations(normalizeForTypes(contract).document).map(ignoreParameterNames))
  const repeated = listProposedOperations().filter((operation) =>
    published.has(ignoreParameterNames(operation)),
  )
  if (repeated.length === 0) return

  log(`Aviso: operaciones de contracts/openapi.yaml que el API ya publica: ${repeated.length}.`)
  log('La fase que migra cada pantalla las borra de ahí:')
  for (const operation of repeated) log(`  ${operation}`)
}

/**
 * Las operaciones propuestas, nombradas como en `listOperations`. Se leen de `src/types/schema.d.ts`, los
 * tipos que salen de `contracts/openapi.yaml`: leer el YAML obligaría a resolverlo, y un `$ref` suyo podría
 * hacer que `verificar` abriera otros archivos o saliera a la red.
 *
 * @throws Si no reconoce la forma de los tipos, para no avisar de menos en silencio.
 */
function listProposedOperations() {
  const text = readFileSync(PROPOSED_TYPES_PATH, 'utf8')
  const { statements } = ts.createSourceFile(PROPOSED_TYPES_PATH, text, ts.ScriptTarget.Latest)
  const paths = statements.find((statement) => statement.name?.text === 'paths')
  // Sin ninguna ruta propuesta, `openapi-typescript` declara `paths` como un alias vacío.
  if (paths && ts.isTypeAliasDeclaration(paths)) return []

  const operations = (paths?.members ?? []).flatMap((path) =>
    (path.type.members ?? [])
      .filter((member) => HTTP_METHODS.includes(member.name.text))
      // Un método que la ruta no tiene queda declarado como `never`.
      .filter((member) => member.type.kind !== ts.SyntaxKind.NeverKeyword)
      .map((member) => operationName(member.name.text, path.name.text)),
  )
  if (operations.length === 0) {
    throw new Error(
      'No se reconocen las rutas de src/types/schema.d.ts: revisa listProposedOperations en scripts/api-contract.mjs.',
    )
  }
  return operations
}

/** Una entrada por operación del documento, como `GET /ruta`. */
function listOperations(document) {
  return Object.entries(document.paths).flatMap(([path, pathItem]) =>
    HTTP_METHODS.filter((method) => method in pathItem).map((method) => operationName(method, path)),
  )
}

function operationName(method, path) {
  return `${method.toUpperCase()} ${path}`
}

/** Dos operaciones son la misma aunque nombren distinto sus parámetros de ruta. */
function ignoreParameterNames(operation) {
  return operation.replace(/\{[^}]+\}/g, '{}')
}

/**
 * El `src/types/api.d.ts` que corresponde al contrato fijado. No escribe nada.
 *
 * @returns El texto, ya con el formato del proyecto, y cuántos parámetros se parcharon.
 */
async function buildTypes() {
  const contract = readJson(CONTRACT_PATH)
  const origin = readJson(ORIGIN_PATH)
  // El commit y la rama van tal cual al encabezado: un salto de línea se saldría del comentario.
  assertOrigin(origin)

  const { document, patchedParameters } = normalizeForTypes(contract)
  const generated = astToString(await openapiTS(document, { transform: binaryAsBlob }))
  const header = [
    `// Generado por scripts/api-contract.mjs desde contracts/api/openapi.json (API en ${origin.commit.slice(0, 7)}, rama ${origin.rama}).`,
    '// No se edita a mano: pnpm contrato:api:tipos.',
  ].join('\n')

  const text = await formatWithPrettier(`${header}\n\n${generated}`, TYPES_PATH, 'typescript')
  return { text, patchedParameters }
}

const BLOB_TYPE = ts.factory.createTypeReferenceNode(ts.factory.createIdentifier('Blob'))
const NULL_TYPE = ts.factory.createLiteralTypeNode(ts.factory.createNull())

/**
 * Un campo `format: binary` (el archivo que se sube con `multipart/form-data` o el que se descarga) es un
 * `Blob` en el navegador, no un texto: así lo tipa `ApiClient`, que manda como `FormData` el cuerpo que trae
 * un archivo. Es la receta de la documentación de openapi-typescript.
 */
function binaryAsBlob(schemaObject) {
  if (schemaObject.format !== 'binary') return undefined
  return schemaObject.nullable ? ts.factory.createUnionTypeNode([BLOB_TYPE, NULL_TYPE]) : BLOB_TYPE
}

/**
 * Revisa que `origen.json` traiga cada campo como texto y con la forma que escribe `update`.
 *
 * @throws Nombrando los campos que fallan, nunca su valor.
 */
function assertOrigin(origin) {
  const invalid = Object.entries(ORIGIN_FIELD_PATTERNS)
    .filter(([field, pattern]) => typeof origin[field] !== 'string' || !pattern.test(origin[field]))
    .map(([field]) => field)
  if (invalid.length > 0) {
    throw new Error(`contracts/api/origen.json no es válido (revisa: ${invalid.join(', ')}). ${UPDATE_HINT}`)
  }
}

/**
 * Lee un JSON versionado.
 *
 * @throws Nombrando el archivo y sin citar su contenido, que podría ser un valor sensible pegado a mano.
 */
function readJson(path) {
  try {
    return JSON.parse(readFileSync(path, 'utf8'))
  } catch (cause) {
    throw new Error(`No se pudo leer ${relative(ROOT, path)} como JSON.`, { cause })
  }
}

function parseOptions(args) {
  // `parseArgs` toma un `--` suelto como fin de las opciones; pnpm lo deja pasar cuando se escribe `-- --file`.
  const withoutSeparator = args[0] === '--' ? args.slice(1) : args
  try {
    return parseArgs({
      args: withoutSeparator,
      options: {
        file: { type: 'string' },
        url: { type: 'string' },
        commit: { type: 'string' },
        branch: { type: 'string' },
      },
    }).values
  } catch (cause) {
    // El mensaje de `parseArgs` repetiría un argumento suelto, que podría ser un valor sensible pegado por error.
    throw new Error('Opciones no válidas. Se aceptan --file, --url, --commit y --branch.', { cause })
  }
}

function parseUpdateOptions(args) {
  const values = parseOptions(args)

  if (Boolean(values.file) === Boolean(values.url)) {
    throw new Error(
      'Indica una sola fuente: --file <ruta> o --url <http://localhost:…/api/docs/openapi.json>.',
    )
  }
  const commit = values.commit?.toLowerCase() ?? ''
  if (!ORIGIN_FIELD_PATTERNS.commit.test(commit)) {
    throw new Error('--commit exige el SHA completo del API: 40 caracteres hexadecimales.')
  }
  if (!ORIGIN_FIELD_PATTERNS.rama.test(values.branch ?? '')) {
    throw new Error('--branch exige el nombre de la rama del API (letras, números, `.`, `_`, `-` y `/`).')
  }

  return {
    file: values.file,
    url: values.url ? parseLocalUrl(values.url) : undefined,
    commit,
    branch: values.branch,
  }
}

function parseLocalUrl(text) {
  let url
  try {
    url = new URL(text)
  } catch {
    throw new Error('--url no es una URL válida.')
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') throw new Error('--url debe ser http o https.')
  if (!LOCAL_HOSTS.has(url.hostname)) {
    throw new Error('--url solo acepta localhost o 127.0.0.1: el documento sale de una copia local del API.')
  }
  if (url.username || url.password) throw new Error('--url no debe llevar usuario ni contraseña.')
  return url
}

/**
 * Lee el documento del archivo o de la URL local, y dice de dónde salió.
 *
 * @returns El texto crudo y la `fuente` para `origen.json`: el nombre del archivo o el origen y la ruta de
 * la URL (sin consulta ni fragmento), nunca una ruta de la máquina ni un valor que viaje en la URL.
 */
async function readSource({ file, url }) {
  if (file) return { text: readFileSync(file, 'utf8'), source: basename(file) }

  // `fetch` y `AbortSignal` son globales de Node; el lint de scripts no los declara, de ahí `globalThis`.
  // Sin redirecciones: una respuesta local no debe poder llevar la petición a otro host.
  const response = await globalThis.fetch(url, {
    redirect: 'error',
    signal: globalThis.AbortSignal.timeout(FETCH_TIMEOUT_MS),
  })
  if (!response.ok) throw new Error(`El API respondió ${response.status} al pedir el documento.`)
  return { text: await response.text(), source: url.origin + url.pathname }
}

/** El error de `JSON.parse` cita un fragmento del texto, y aquí el texto puede traer valores sensibles. */
function parseOpenApi(text) {
  let document
  try {
    document = JSON.parse(text)
  } catch {
    throw new Error('La fuente no es un JSON válido.')
  }
  if (typeof document?.openapi !== 'string' || typeof document.paths !== 'object' || !document.paths) {
    throw new Error('La fuente no parece un OpenAPI: faltan `openapi` o `paths`.')
  }
  return document
}

/**
 * Fecha local de la máquina como AAAA-MM-DD. Se usa local y no UTC porque al caer la tarde en América la
 * fecha UTC ya es la del día siguiente; la configuración `en-CA` solo está para obtener ese formato.
 */
function today() {
  return new Intl.DateTimeFormat('en-CA').format(new Date())
}

/**
 * Da formato con la configuración de Prettier del proyecto, para que `format:check` no se queje de un
 * archivo generado.
 *
 * @remarks
 * Con el parser `json`, Prettier conserva expandido un objeto que ya traía un salto de línea tras la `{` y
 * compacta el resto lo que cabe en el ancho. Por eso el resultado depende de la forma del texto de
 * entrada: aquí el contrato entra sin saltos de línea y el origen entra expandido.
 */
async function formatWithPrettier(text, filePath, parser) {
  const config = await resolveConfig(filePath, { editorconfig: true })
  return format(text, { ...config, parser })
}

try {
  await main()
} catch (cause) {
  error(cause instanceof Error ? cause.message : cause)
  process.exitCode = 1
}
