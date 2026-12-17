import { describe, expect, it } from 'vitest'

import {
  DOCUMENTED_PROBLEM_SLUGS,
  PROBLEM_TYPE_PREFIX,
  RUNTIME_PROBLEM_SLUGS,
  parseProblem,
  parseRetryAfter,
  slugOf,
} from './problem'

/**
 * Los 3 que el API devuelve en la práctica y su contrato todavía no documenta: sin contrato con qué compararlos,
 * van escritos aparte para que quitar uno del catálogo falle. Los documentados los compara
 * `problem-contract.test.ts`.
 */
const DE_EJECUCION = ['prohibido', 'metodo-no-permitido', 'no-disponible']

describe('parseProblem', () => {
  it('lee un problema válido y conserva sus extensiones', () => {
    const body = JSON.stringify({
      type: `${PROBLEM_TYPE_PREFIX}validacion`,
      title: 'Datos inválidos',
      status: 422,
      detail: 'Revise los campos.',
      instance: '/api/v1/sesion/ingresar',
      errores: [{ campo: 'correo', mensaje: 'Correo no válido' }],
      traceId: 'abc-123',
    })

    expect(parseProblem(body)).toEqual({
      type: `${PROBLEM_TYPE_PREFIX}validacion`,
      title: 'Datos inválidos',
      status: 422,
      detail: 'Revise los campos.',
      instance: '/api/v1/sesion/ingresar',
      errores: [{ campo: 'correo', mensaje: 'Correo no válido' }],
      traceId: 'abc-123',
    })
  })

  it('sin `type`, el problema es `about:blank` (RFC 9457)', () => {
    expect(parseProblem('{"title":"Algo falló"}')).toEqual({ type: 'about:blank', title: 'Algo falló' })
  })

  it('un objeto cualquiera, como el `{"message":"Server Error"}` de otros servidores, es un problema `about:blank` sin título', () => {
    expect(parseProblem('{"message":"Server Error"}')).toMatchObject({ type: 'about:blank' })
    expect(parseProblem('{"message":"Server Error"}')?.title).toBeUndefined()
    expect(parseProblem('{}')).toEqual({ type: 'about:blank' })
  })

  it.each([
    ['un arreglo', '[]'],
    ['un texto JSON', '"no autenticado"'],
    ['un número', '401'],
    ['null', 'null'],
    ['un cuerpo vacío', ''],
    ['HTML', '<!doctype html><html></html>'],
    ['un `status` que es texto', '{"type":"about:blank","status":"401"}'],
  ])('un cuerpo que no es un problema (%s) da undefined y no lanza', (_nombre, body) => {
    expect(parseProblem(body)).toBeUndefined()
  })

  it.each([
    ['no es un arreglo', { errores: 'correo' }],
    ['trae un elemento sin `mensaje`', { errores: [{ campo: 'correo' }] }],
    [
      'mezcla un elemento válido con uno sin `mensaje`',
      { errores: [{ campo: 'a', mensaje: 'Error de a' }, { campo: 'b' }] },
    ],
  ])('un `errores` mal formado (%s) se descarta y el resto del problema se conserva', (_nombre, extra) => {
    const body = JSON.stringify({
      type: `${PROBLEM_TYPE_PREFIX}validacion`,
      title: 'Datos inválidos',
      ...extra,
    })

    expect(parseProblem(body)).toEqual({ type: `${PROBLEM_TYPE_PREFIX}validacion`, title: 'Datos inválidos' })
  })

  it('una clave `__proto__` del cuerpo no contamina el problema ni su prototipo', () => {
    const body =
      '{"type":"about:blank","__proto__":{"detail":"inyectado","errores":[{"campo":"x","mensaje":"y"}]}}'

    const problem = parseProblem(body)

    expect(problem?.detail).toBeUndefined()
    expect(problem?.errores).toBeUndefined()
    expect(({} as { detail?: string }).detail).toBeUndefined()
  })
})

describe('el catálogo de type', () => {
  it('tiene los 3 de ejecución', () => {
    expect([...RUNTIME_PROBLEM_SLUGS]).toEqual(DE_EJECUCION)
  })
})

describe('slugOf', () => {
  const problemaDe = (type: string) => ({ type })

  // Con el `type` escrito completo: si cambia el prefijo, fallan. De estos cuatro depende lo que hace el panel.
  it.each([
    ['urn:seguridad-privada:problema:no-autenticado', 'no-autenticado'],
    ['urn:seguridad-privada:problema:sesion-expirada', 'sesion-expirada'],
    ['urn:seguridad-privada:problema:prohibido', 'prohibido'],
    ['urn:seguridad-privada:problema:no-encontrado', 'no-encontrado'],
  ])('lee %s como `%s`', (type, slug) => {
    expect(slugOf({ type })).toBe(slug)
  })

  it.each(DOCUMENTED_PROBLEM_SLUGS)('reconoce el type documentado %s', (slug) => {
    expect(slugOf(problemaDe(`${PROBLEM_TYPE_PREFIX}${slug}`))).toBe(slug)
  })

  it.each(DE_EJECUCION)('reconoce el type de ejecución %s', (slug) => {
    expect(slugOf(problemaDe(`${PROBLEM_TYPE_PREFIX}${slug}`))).toBe(slug)
  })

  it.each([
    ['con un prefijo ajeno del mismo largo', 'xyz:seguridad-privada:problema:no-autenticado'],
    ['con otro dominio', 'https://ejemplo.test/problemas/no-autenticado'],
    ['`about:blank`', 'about:blank'],
    ['el `error` sin nombre que manda el filtro del API', `${PROBLEM_TYPE_PREFIX}error`],
    ['un nombre que no está en el catálogo', `${PROBLEM_TYPE_PREFIX}inventado`],
    ['el prefijo sin nombre', PROBLEM_TYPE_PREFIX],
    ['un nombre del catálogo con mayúsculas', `${PROBLEM_TYPE_PREFIX}No-Autenticado`],
    ['un nombre del catálogo con un sufijo', `${PROBLEM_TYPE_PREFIX}validacion/otro`],
    ['un nombre del prototipo de los objetos', `${PROBLEM_TYPE_PREFIX}constructor`],
  ])('da `desconocido` para un type %s', (_nombre, type) => {
    expect(slugOf(problemaDe(type))).toBe('desconocido')
  })

  it('da `desconocido` cuando no hay problema', () => {
    expect(slugOf(undefined)).toBe('desconocido')
  })
})

describe('parseRetryAfter', () => {
  const ahora = Date.parse('2026-12-01T12:00:00Z')

  it.each([
    ['segundos', '120', 120],
    ['cero', '0', 0],
    ['segundos con espacios a los lados', ' 45 ', 45],
  ])('lee %s', (_nombre, valor, esperado) => {
    expect(parseRetryAfter(valor, ahora)).toBe(esperado)
  })

  it('lee una fecha HTTP futura como los segundos que faltan', () => {
    expect(parseRetryAfter('Tue, 01 Dec 2026 12:01:30 GMT', ahora)).toBe(90)
  })

  it('redondea hacia arriba los segundos que faltan de una fecha HTTP', () => {
    expect(parseRetryAfter('Tue, 01 Dec 2026 12:01:30 GMT', ahora + 500)).toBe(90)
  })

  it('una fecha HTTP igual al momento actual o que ya pasó da 0', () => {
    expect(parseRetryAfter('Tue, 01 Dec 2026 12:00:00 GMT', ahora)).toBe(0)
    expect(parseRetryAfter('Tue, 01 Dec 2026 11:00:00 GMT', ahora)).toBe(0)
  })

  it.each([
    ['texto', 'pronto'],
    ['texto con un número', 'texto 5'],
    ['un decimal', '12.5'],
    ['un negativo', '-5'],
    ['una fecha sin zona horaria', 'Tue, 01 Dec 2026 12:01:30'],
    ['una fecha en un formato obsoleto', 'Tuesday, 01-Dec-26 12:01:30 GMT'],
    ['una cadena vacía', ''],
    ['solo espacios', '   '],
  ])('da undefined con %s', (_nombre, valor) => {
    expect(parseRetryAfter(valor, ahora)).toBeUndefined()
  })

  it('da undefined cuando la cabecera no viene', () => {
    expect(parseRetryAfter(undefined, ahora)).toBeUndefined()
  })

  it.each([
    ['unos segundos de más', '999999'],
    ['cientos de dígitos', '9'.repeat(400)],
    ['una fecha en el año 9999', 'Fri, 31 Dec 9999 23:59:59 GMT'],
  ])('no pasa de 24 horas con %s', (_nombre, valor) => {
    expect(parseRetryAfter(valor, ahora)).toBe(86_400)
  })
})
