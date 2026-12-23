import { describe, expect, it } from 'vitest'

import { formatearDomicilio } from './domicilio'

describe('formatearDomicilio', () => {
  it('incluye número interior cuando viene y traduce la clave INEGI', () => {
    expect(
      formatearDomicilio({
        calle: 'Av. Reforma',
        numeroExterior: '100',
        numeroInterior: '4B',
        colonia: 'Centro',
        codigoPostal: '72000',
        municipio: 'Puebla',
        entidadFederativaClave: '21',
      }),
    ).toBe('Av. Reforma 100 Int. 4B, Col. Centro, C.P. 72000, Puebla, Puebla')
  })

  it('omite número interior cuando es nulo y conserva una clave desconocida', () => {
    expect(
      formatearDomicilio({
        calle: 'Calle Norte',
        numeroExterior: '25',
        numeroInterior: null,
        colonia: 'Jardines',
        codigoPostal: '06600',
        municipio: 'Cuauhtémoc',
        entidadFederativaClave: '99',
      }),
    ).toBe('Calle Norte 25, Col. Jardines, C.P. 06600, Cuauhtémoc, 99')
  })
})
