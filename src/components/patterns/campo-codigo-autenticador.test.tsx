import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'

import {
  CampoCodigoAutenticador,
  CasillasCodigoAutenticador,
  DIGITOS_CODIGO_AUTENTICADOR,
  REGEXP_CODIGO_AUTENTICADOR,
} from './campo-codigo-autenticador'

describe('la regla del código del autenticador', () => {
  it('son seis dígitos', () => {
    expect(DIGITOS_CODIGO_AUTENTICADOR).toBe(6)
    expect(REGEXP_CODIGO_AUTENTICADOR.test('123456')).toBe(true)
    expect(REGEXP_CODIGO_AUTENTICADOR.test('000000')).toBe(true)
  })

  it.each(['12345', '1234567', '12345a', 'abcdef', '123 456', ' 123456', '123456 ', '123456\n', ''])(
    'rechaza %j',
    (codigo) => {
      expect(REGEXP_CODIGO_AUTENTICADOR.test(codigo)).toBe(false)
    },
  )
})

function CampoDePrueba({ error }: { error?: string }) {
  const { register } = useForm()
  return (
    <CampoCodigoAutenticador
      registro={register('codigo')}
      error={error}
      etiqueta="Código de su autenticador"
      ayuda="Seis dígitos de su aplicación."
    />
  )
}

describe('CampoCodigoAutenticador', () => {
  it('muestra la etiqueta y la ayuda que le pasa cada pantalla', () => {
    render(<CampoDePrueba />)

    const campo = screen.getByLabelText(/Código de su autenticador/)
    expect(campo).toHaveAttribute('maxlength', '6')
    expect(campo).toHaveAttribute('autocomplete', 'one-time-code')
    expect(screen.getByText('Seis dígitos de su aplicación.')).toBeInTheDocument()
  })

  it('muestra el error cuando lo hay', () => {
    render(<CampoDePrueba error="El código tiene 6 dígitos" />)

    expect(screen.getByText('El código tiene 6 dígitos')).toBeInTheDocument()
  })
})

function CasillasDePrueba({ alCompletar }: { alCompletar: () => void }) {
  const [valor, setValor] = useState('')
  return <CasillasCodigoAutenticador id="codigo" value={valor} onChange={setValor} onComplete={alCompletar} />
}

describe('CasillasCodigoAutenticador', () => {
  it('acepta solo dígitos y avisa al completar el sexto', async () => {
    const usuario = userEvent.setup()
    const alCompletar = vi.fn()
    render(<CasillasDePrueba alCompletar={alCompletar} />)
    const entrada = screen.getByRole('textbox')

    await usuario.type(entrada, '12a345')
    expect(entrada).toHaveValue('12345')
    expect(alCompletar).not.toHaveBeenCalled()

    await usuario.type(entrada, '6')
    expect(entrada).toHaveValue('123456')
    expect(alCompletar).toHaveBeenCalledTimes(1)
  })
})
