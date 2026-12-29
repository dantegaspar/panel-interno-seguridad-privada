import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createRef, useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { agruparHexadecimal, CampoHexadecimal, limpiarHexadecimal } from '@/components/ui/campo-hexadecimal'
import { Campo } from '@/components/patterns/formulario'

function CampoHexadecimalControlado({
  longitud = 16,
  valorInicial = '',
  alCambiar,
  mostrarEstado = true,
  error,
  ayuda,
  inputRef,
}: {
  longitud?: number
  valorInicial?: string
  alCambiar?: (valor: string) => void
  mostrarEstado?: boolean
  error?: string
  ayuda?: string
  inputRef?: React.Ref<HTMLInputElement>
}) {
  const [valor, setValor] = useState(valorInicial)
  return (
    <Campo id="huella-prueba" etiqueta="Huella del certificado" ayuda={ayuda} error={error}>
      <CampoHexadecimal
        id="huella-prueba"
        ref={inputRef}
        longitud={longitud}
        value={valor}
        onChange={(nuevo) => {
          setValor(nuevo)
          alCambiar?.(nuevo)
        }}
        mostrarEstado={mostrarEstado}
      />
    </Campo>
  )
}

describe('funciones de formato hexadecimal', () => {
  it('limpia separadores y caracteres no válidos, convierte a mayúsculas y recorta al límite', () => {
    expect(limpiarHexadecimal(' a1b2-c3d4:e5f6_0718 ', 16)).toBe('A1B2C3D4E5F60718')
    expect(limpiarHexadecimal('g1h2z3')).toBe('123')
    expect(limpiarHexadecimal('00112233445566778899', 16)).toBe('0011223344556677')
  })

  it('agrupa en bloques de cuatro separados por espacio sin dejar espacio al final', () => {
    expect(agruparHexadecimal('')).toBe('')
    expect(agruparHexadecimal('A1B')).toBe('A1B')
    expect(agruparHexadecimal('A1B2')).toBe('A1B2')
    expect(agruparHexadecimal('A1B2C')).toBe('A1B2 C')
    expect(agruparHexadecimal('A1B2C3D4E5F60718')).toBe('A1B2 C3D4 E5F6 0718')
  })
})

describe('CampoHexadecimal', () => {
  it('agrupa de cuatro en cuatro, usa fuente de ancho fijo y actualiza el conteo hasta Completa', async () => {
    const user = userEvent.setup()
    const alCambiar = vi.fn()
    render(<CampoHexadecimalControlado alCambiar={alCambiar} />)

    const campo = screen.getByLabelText('Huella del certificado')
    expect(campo).toHaveClass('font-mono')
    expect(screen.getByText('Faltan 16 caracteres')).toBeInTheDocument()

    await user.type(campo, 'a1b2c3d4e5')
    expect(campo).toHaveValue('A1B2 C3D4 E5')
    expect(alCambiar).toHaveBeenLastCalledWith('A1B2C3D4E5')
    expect(screen.getByText('Faltan 6 caracteres')).toBeInTheDocument()

    await user.type(campo, 'f6071')
    expect(campo).toHaveValue('A1B2 C3D4 E5F6 071')
    expect(screen.getByText('Falta 1 carácter')).toBeInTheDocument()

    await user.type(campo, '8')
    expect(campo).toHaveValue('A1B2 C3D4 E5F6 0718')
    expect(alCambiar).toHaveBeenLastCalledWith('A1B2C3D4E5F60718')
    expect(screen.getByText('Completa')).toBeInTheDocument()
  })

  it('rechaza caracteres fuera de 0-9 y A-F y limita a la longitud indicada', async () => {
    const user = userEvent.setup()
    const alCambiar = vi.fn()
    render(<CampoHexadecimalControlado longitud={8} alCambiar={alCambiar} />)

    const campo = screen.getByLabelText('Huella del certificado')
    await user.type(campo, 'a1b2g3z4!@#c5d6')
    expect(campo).toHaveValue('A1B2 34C5')
    expect(alCambiar).toHaveBeenLastCalledWith('A1B234C5')
    expect(screen.getByText('Completa')).toBeInTheDocument()
  })

  it('permite pegar con o sin espacios o guiones, normaliza a mayúsculas y recorta el exceso', async () => {
    const user = userEvent.setup()
    const alCambiar = vi.fn()
    render(<CampoHexadecimalControlado alCambiar={alCambiar} />)

    const campo = screen.getByLabelText('Huella del certificado')
    await user.click(campo)
    await user.paste('  a1b2-c3d4 e5f6-0718  ')
    expect(campo).toHaveValue('A1B2 C3D4 E5F6 0718')
    expect(alCambiar).toHaveBeenLastCalledWith('A1B2C3D4E5F60718')
    expect(screen.getByText('Completa')).toBeInTheDocument()

    await user.clear(campo)
    await user.paste('00112233445566778899aabb')
    expect(campo).toHaveValue('0011 2233 4455 6677')
    expect(alCambiar).toHaveBeenLastCalledWith('0011223344556677')
  })

  it('no pierde caracteres ni mueve el cursor al intentar escribir en medio cuando ya está completa', async () => {
    const user = userEvent.setup()
    render(<CampoHexadecimalControlado valorInicial="A1B2C3D4E5F60718" />)

    const campo = screen.getByLabelText('Huella del certificado') as HTMLInputElement
    campo.focus()
    campo.setSelectionRange(2, 2)
    await user.keyboard('f')

    expect(campo).toHaveValue('A1B2 C3D4 E5F6 0718')
    expect(campo.selectionStart).toBe(2)
    expect(campo.selectionEnd).toBe(2)
  })

  it('mantiene el cursor al insertar, rechazar caracteres inválidos y pegar en medio', async () => {
    const user = userEvent.setup()
    render(<CampoHexadecimalControlado valorInicial="A1B2C3D4" />)

    const campo = screen.getByLabelText('Huella del certificado') as HTMLInputElement
    campo.focus()

    // Insertar un carácter válido en medio (posición 2: A1|B2 C3D4 -> A1F|B 2C3D 4).
    campo.setSelectionRange(2, 2)
    await user.keyboard('f')
    expect(campo).toHaveValue('A1FB 2C3D 4')
    expect(campo.selectionStart).toBe(3)

    // Escribir un carácter no válido en medio no mueve el cursor.
    await user.keyboard('g')
    expect(campo).toHaveValue('A1FB 2C3D 4')
    expect(campo.selectionStart).toBe(3)

    // Insertar justo antes de un separador (posición 4: A1FB| 2C3D 4 -> A1FB 0|2C3 D4).
    campo.setSelectionRange(4, 4)
    await user.keyboard('0')
    expect(campo).toHaveValue('A1FB 02C3 D4')
    expect(campo.selectionStart).toBe(6)

    // Pegar en medio conserva la posición justo después de lo pegado.
    campo.setSelectionRange(2, 2)
    await user.paste('ee-99')
    expect(campo).toHaveValue('A1EE 99FB 02C3 D4')
    expect(campo.selectionStart).toBe(7)

    // Pegar solo caracteres inválidos deja valor y cursor intactos.
    await user.paste('xyz-')
    expect(campo).toHaveValue('A1EE 99FB 02C3 D4')
    expect(campo.selectionStart).toBe(7)
  })

  it('al pegar de más en medio recorta lo pegado, no lo que ya estaba escrito después', async () => {
    const user = userEvent.setup()
    render(<CampoHexadecimalControlado valorInicial="3F2A9C4107BED5E8" />)

    const campo = screen.getByLabelText('Huella del certificado') as HTMLInputElement
    campo.focus()

    // Con el segundo bloque seleccionado solo caben cuatro caracteres.
    campo.setSelectionRange(5, 9)
    await user.paste('aabbccdd')
    expect(campo).toHaveValue('3F2A AABB 07BE D5E8')
    expect(campo.selectionStart).toBe(9)

    // Completa y sin nada seleccionado, no cabe nada.
    campo.setSelectionRange(4, 4)
    await user.paste('1234')
    expect(campo).toHaveValue('3F2A AABB 07BE D5E8')
  })

  it('borra el carácter correspondiente al usar Retroceso o Suprimir junto a un espacio separador', async () => {
    const user = userEvent.setup()
    render(<CampoHexadecimalControlado valorInicial="A1B2C3D4" />)

    const campo = screen.getByLabelText('Huella del certificado') as HTMLInputElement
    campo.focus()

    // Retroceso justo después del espacio (A1B2 |C3D4) elimina el «2» -> A1B|C 3D4.
    campo.setSelectionRange(5, 5)
    await user.keyboard('{Backspace}')
    expect(campo).toHaveValue('A1BC 3D4')
    expect(campo.selectionStart).toBe(3)

    // Suprimir justo antes del espacio (A1BC| 3D4) elimina el «3» -> A1BC| D4.
    campo.setSelectionRange(4, 4)
    await user.keyboard('{Delete}')
    expect(campo).toHaveValue('A1BC D4')
    expect(campo.selectionStart).toBe(4)
  })

  it('enlaza descripción accesible, error y referencia del formulario y permite ocultar el estado', () => {
    const ref = createRef<HTMLInputElement>()
    const { rerender } = render(
      <CampoHexadecimalControlado inputRef={ref} error="Ingrese exactamente 16 caracteres hexadecimales." />,
    )

    const campo = screen.getByLabelText('Huella del certificado')
    expect(campo).toHaveAttribute('aria-invalid', 'true')
    expect(campo).toHaveAccessibleDescription(
      'Ingrese exactamente 16 caracteres hexadecimales. Faltan 16 caracteres',
    )
    expect(ref.current).toBe(campo)

    rerender(<CampoHexadecimalControlado mostrarEstado={false} />)
    expect(screen.queryByText(/Faltan/)).not.toBeInTheDocument()
  })
})
