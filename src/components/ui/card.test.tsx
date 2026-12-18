import { render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Card } from './card'

describe('tarjetas', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('una tarjeta sola no avisa', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(<Card>Contenido</Card>)
    expect(error).not.toHaveBeenCalled()
  })

  it('una tarjeta dentro de otra avisa en desarrollo', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    render(
      <Card>
        <Card>Contenido</Card>
      </Card>,
    )
    expect(error).toHaveBeenCalledWith(expect.stringContaining('no se anidan'))
  })
})
