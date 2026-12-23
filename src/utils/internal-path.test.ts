import { describe, expect, it, vi } from 'vitest'

import { isInternalPath, returnSearchFor, returnSearchSchema, safeRedirectTarget } from './internal-path'

describe('isInternalPath', () => {
  it.each(['/', '/f/abc/viviendas?pagina=2#x'])('acepta %j', (path) => {
    expect(isInternalPath(path)).toBe(true)
  })

  it.each([
    'https://ejemplo.test',
    '//ejemplo.test',
    '/\\ejemplo.test',
    '\\\\ejemplo.test',
    '/f\\abc',
    'javascript:alert(1)',
    '/\t/ejemplo.test',
    '/\n/ejemplo.test',
    '/\r/ejemplo.test',
    '/f\u007f',
    '',
    'f/abc',
  ])('rechaza %j', (path) => {
    expect(isInternalPath(path)).toBe(false)
  })
})

const guardada = (volver: unknown) => returnSearchSchema.parse({ volver }).volver

describe('returnSearchSchema', () => {
  it('conserva una ruta interna', () => {
    expect(guardada('/f/abc')).toBe('/f/abc')
  })

  it.each(['//ejemplo.test', 7])('descarta %j sin fallar', (value) => {
    expect(guardada(value)).toBeUndefined()
  })
})

describe('un destino que es una pantalla de acceso', () => {
  it.each([
    '/ingresar',
    '/ingresar?volver=%2Ff%2Fabc',
    '/ingresar?q=1',
    '/VERIFICAR',
    '/verificar/',
    '/doble-factor',
    '/codigos-recuperacion',
    '/recuperacion',
    '/olvido',
    '/f/../ingresar',
    '/.//verificar',
    '/f/..//verificar',
    '/%69ngresar',
    '/verifica%72?token=t',
    '/definir-contrasena?token=t',
    // Un `%xx` mal escrito no se puede leer.
    '/f/%E0%A4%A',
  ])('se descarta %j', (path) => {
    expect(guardada(path)).toBeUndefined()
    expect(safeRedirectTarget(path)).toBe('/')
  })

  it('se descarta también con la base donde se publica el panel por delante', () => {
    vi.stubEnv('BASE_URL', '/panel-admin/')

    expect(safeRedirectTarget('/panel-admin/ingresar')).toBe('/')
    expect(safeRedirectTarget('/Panel-Admin//verificar')).toBe('/')
    expect(safeRedirectTarget('/panel-admin/f/abc')).toBe('/panel-admin/f/abc')

    vi.unstubAllEnvs()
  })

  it.each(['/ingresos', '/verificaciones', '/f/abc/ingresar', '/f/abc?volver=/ingresar'])(
    'no confunde %j con una pantalla de acceso',
    (path) => {
      expect(safeRedirectTarget(path)).toBe(path)
    },
  )
})

describe('safeRedirectTarget', () => {
  it('sin destino, o con uno que no es del panel, va al inicio', () => {
    expect(safeRedirectTarget(undefined)).toBe('/')
    expect(safeRedirectTarget('https://ejemplo.test')).toBe('/')
  })

  it('conserva la ruta interna, con su búsqueda', () => {
    expect(safeRedirectTarget('/f/abc/viviendas?pagina=2')).toBe('/f/abc/viviendas?pagina=2')
  })
})

describe('returnSearchFor', () => {
  it('no guarda el regreso cuando se iba al inicio', () => {
    expect(returnSearchFor('/')).toEqual({})
  })

  it('guarda cualquier otra ruta, con su búsqueda', () => {
    expect(returnSearchFor('/clientes?pagina=2')).toEqual({ volver: '/clientes?pagina=2' })
  })
})
