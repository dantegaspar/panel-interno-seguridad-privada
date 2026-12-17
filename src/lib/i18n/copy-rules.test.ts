import { describe, expect, it } from 'vitest'

import { recursosEsMX } from './es-MX'

/**
 * La regla de textos para el público (LEEME.md). Aquí se busca en los textos de `es-MX` que no haya palabras
 * técnicas, «no disponible» ni tuteo; el tono de un aviso se revisa a mano y los textos que llegan del API no
 * pasan por aquí.
 */

/** La expresión como palabras enteras, también junto a letras acentuadas. */
const palabras = (expresion: string) => new RegExp(`(?<![\\p{L}\\d])(?:${expresion})(?![\\p{L}\\d])`, 'iu')

const PUBLICAR = 'publi(?:ca(?:r|rá|rán|n|ndo|d[oa]s?|ción|ciones)?|que|quen)'
const TECNICAS = `servidor(?:es)?|api|endpoints?|backend|frontend|mocks?|json|https?|csrf|tokens?|payload|cach[eé]|teselas|${PUBLICAR}`
const TUTEO =
  'tú|tu|tus|te|ti|contigo|tuy[oa]s?|tienes|puedes|quieres|debes|necesitas|estás|eres|has|haces|sabes|podrás|tendrás|verás|deberás|recibirás|perderás|inténtalo|revísalo|guárdalo|cópialo|bórralo|escríbelo|ábrelo|compártelo|asegúrate|comunícate|regístrate|fíjate'
const IMPERATIVOS =
  'Revisa|Pide|Escribe|Elige|Selecciona|Ingresa|Agrega|Añade|Usa|Verifica|Vuelve|Recarga|Intenta|Contacta|Haz|Pon|Dibuja|Genera|Captura|Registra|Asigna|Comparte|Guarda|Descarga|Sube|Abre|Cierra|Confirma|Busca|Define|Toca|Pulsa|Presiona|Indica|Escanea'

const REGLAS = {
  'palabra técnica': palabras(TECNICAS),
  '«red» como internet': palabras(
    '(?:sin|la|a la|en la|de la) red|(?:error|falla|fallo|problema|caída) de (?:la )?red',
  ),
  'código de estado': palabras('(?:error|código|estado|status)\\s*[1-5]\\d\\d'),
  '«no disponible»': palabras('no (?:está|están|esté|estén) disponibles?|no disponibles?'),
  tuteo: palabras(TUTEO),
  // Al inicio de una frase y con algo detrás: «Captura», sola como título, no es una orden.
  'imperativo de «tú»': new RegExp(
    `(?:^|[.;:!?]\\s+|[¿¡]\\s*)[¿¡]?(?:${IMPERATIVOS})(?=\\s+[\\p{L}\\d«{])`,
    'iu',
  ),
}

type Regla = keyof typeof REGLAS

/** Textos que rompen una regla a propósito, con su motivo. */
const PERMITIDOS: Record<string, Regla[]> = {}

function reunirTextos(valor: unknown, clave: string): [string, string][] {
  if (typeof valor === 'string') return [[clave, valor]]
  return Object.entries(valor as Record<string, unknown>).flatMap(([nombre, hijo]) =>
    reunirTextos(hijo, `${clave}.${nombre}`),
  )
}

const TEXTOS = new Map(
  Object.entries(recursosEsMX).flatMap(([espacio, recurso]) =>
    Object.entries(recurso).flatMap(([nombre, valor]) => reunirTextos(valor, `${espacio}:${nombre}`)),
  ),
)

const reglasQueRompe = (texto: string) =>
  (Object.keys(REGLAS) as Regla[]).filter((regla) => REGLAS[regla].test(texto))

describe('la regla de textos para el público', () => {
  it('ningún texto del panel la rompe, salvo lo permitido', () => {
    expect(TEXTOS.size).toBeGreaterThan(100)
    const faltas = [...TEXTOS].flatMap(([clave, texto]) =>
      reglasQueRompe(texto)
        .filter((regla) => !PERMITIDOS[clave]?.includes(regla))
        .map((regla) => `${clave} · ${regla} · «${REGLAS[regla].exec(texto)?.[0].trim()}»`),
    )

    expect(faltas).toEqual([])
  })

  it.each<[string, Regla]>([
    ['No hay conexión con el servidor', 'palabra técnica'],
    ['Cuando el sistema la publica', 'palabra técnica'],
    ['Se publicará pronto', 'palabra técnica'],
    ['Falta su publicación', 'palabra técnica'],
    ['Cuando se publiquen', 'palabra técnica'],
    ['Revise la red', '«red» como internet'],
    ['Sin red', '«red» como internet'],
    ['Error de red', '«red» como internet'],
    ['Error 500', 'código de estado'],
    ['Esta sección no está disponible', '«no disponible»'],
    ['Lector no disponible', '«no disponible»'],
    ['No tienes permiso', 'tuteo'],
    ['Revisa los datos', 'imperativo de «tú»'],
    ['¡Revisa los datos!', 'imperativo de «tú»'],
    ['¿Operación completada? Selecciona {{nombre}}', 'imperativo de «tú»'],
  ])('atrapa «%s» (%s)', (texto, regla) => {
    expect(reglasQueRompe(texto)).toContain(regla)
  })

  it.each([
    'Red {{red}}',
    'Tipo de red',
    'Permiso de servicio',
    'Servicios autorizados',
    'Sin conexión registrada',
    'Revise su conexión a internet',
    'Activa',
    'Captura',
    'Inténtelo de nuevo',
    'Compártalo solo con quien lo necesite',
    'Pruebe con otra búsqueda',
    'Atención al público',
  ])('deja pasar «%s»', (texto) => {
    expect(reglasQueRompe(texto)).toEqual([])
  })

  it.each(Object.entries(PERMITIDOS))('la excepción de %s sigue haciendo falta', (clave, reglas) => {
    expect(reglasQueRompe(TEXTOS.get(clave) ?? '')).toEqual(expect.arrayContaining(reglas))
  })
})
