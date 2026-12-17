import { describe, expect, it } from 'vitest'

import { formatDayMonth, getInitials, maskId, maskPhone } from './format'

describe('formato de datos personales', () => {
  it('enmascara el teléfono dejando solo los últimos cuatro dígitos', () => {
    expect(maskPhone('2221234567')).toBe('••• ••• 4567')
    expect(maskPhone('(222) 123-4567')).toBe('••• ••• 4567')
    expect(maskPhone('12')).toBe('••••')
  })

  it('enmascara la identificación conservando el largo', () => {
    expect(maskId('ABCD123456')).toBe('••••••3456')
    expect(maskId('1234')).toBe('••••')
  })

  it('obtiene iniciales de nombre y primer apellido', () => {
    expect(getInitials('Laura Méndez Ruiz')).toBe('LM')
    expect(getInitials('  Carlos ')).toBe('C')
  })
})

describe('formato de fechas', () => {
  it('escribe día y mes sin año ni corrimiento por zona horaria', () => {
    expect(formatDayMonth('2026-12-18')).toMatch(/^18 dic/)
    expect(formatDayMonth('2027-01-01T00:00:00Z')).toMatch(/^1 ene/)
  })
})
