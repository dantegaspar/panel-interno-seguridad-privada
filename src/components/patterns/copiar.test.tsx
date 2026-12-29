import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'

import { BotonCopiar } from './copiar'

describe('BotonCopiar', () => {
  it.each([
    ['Correo electrónico', 'Copiar correo electrónico'],
    ['PIN del guardia', 'Copiar PIN del guardia'],
  ])('con «%s» se llama «%s»', (que, nombre) => {
    render(
      <TooltipProvider>
        <BotonCopiar texto="valor" que={que} />
      </TooltipProvider>,
    )
    expect(screen.getByRole('button', { name: nombre })).toBeInTheDocument()
  })
})
