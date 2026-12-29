import { describe, expect, it } from 'vitest'

import { isConnectedApiRoute } from './connected-routes'

describe('connected-routes', () => {
  it('marca como conectadas las rutas de Centinelas, bitácora y guardias propios con sus métodos', () => {
    expect(isConnectedApiRoute('GET', '/empresa/fraccionamientos/f-1/centinelas')).toBe(true)
    expect(isConnectedApiRoute('POST', '/empresa/fraccionamientos/f-1/centinelas')).toBe(true)
    expect(isConnectedApiRoute('POST', '/empresa/fraccionamientos/f-1/centinelas/cen-1/baja')).toBe(true)
    expect(isConnectedApiRoute('GET', '/empresa/acciones')).toBe(true)
    expect(isConnectedApiRoute('GET', '/empresa/fraccionamientos/f-1')).toBe(true)
    expect(isConnectedApiRoute('PATCH', '/empresa/fraccionamientos/f-1')).toBe(true)

    expect(isConnectedApiRoute('DELETE', '/empresa/fraccionamientos/f-1/centinelas')).toBe(false)
    expect(isConnectedApiRoute('GET', '/empresa/fraccionamientos/f-1/centinelas/cen-1/baja')).toBe(false)
  })
})
