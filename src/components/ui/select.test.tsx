import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'

import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  VALOR_SELECT_VACIO,
  valorDesdeSelect,
  valorParaSelect,
} from '@/components/ui/select'
import { Campo } from '@/components/patterns/formulario'

function SelectorControlado({
  conOpcionVacia = false,
  opciones = [
    { valor: 'a', etiqueta: 'Opción A' },
    { valor: 'b', etiqueta: 'Opción B' },
  ],
  alCambiar,
  deshabilitado = false,
}: {
  conOpcionVacia?: boolean
  opciones?: { valor: string; etiqueta: string }[]
  alCambiar?: (valor: string) => void
  deshabilitado?: boolean
}) {
  const [valor, setValor] = useState('')
  return (
    <Select
      disabled={deshabilitado}
      value={conOpcionVacia ? valorParaSelect(valor) : valor}
      onValueChange={(nuevo) => {
        const limpio = conOpcionVacia ? valorDesdeSelect(nuevo) : nuevo
        setValor(limpio)
        alCambiar?.(limpio)
      }}
    >
      <SelectTrigger id="selector-prueba">
        <SelectValue placeholder="Seleccione una opción" />
      </SelectTrigger>
      <SelectContent>
        {conOpcionVacia ? <SelectItem value={VALOR_SELECT_VACIO}>Todas</SelectItem> : null}
        {opciones.map((opcion) => (
          <SelectItem key={opcion.valor} value={opcion.valor}>
            {opcion.etiqueta}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

describe('Select', () => {
  it('abre debajo del campo con fondo opaco y permite seleccionar y volver a vacío', async () => {
    const user = userEvent.setup()
    const alCambiar = vi.fn()
    render(
      <Campo id="selector-prueba" etiqueta="Tipo">
        <SelectorControlado conOpcionVacia alCambiar={alCambiar} />
      </Campo>,
    )

    const disparador = screen.getByRole('combobox', { name: 'Tipo' })
    expect(disparador).toHaveTextContent('Todas')

    await user.click(disparador)
    const lista = await screen.findByRole('listbox')
    expect(lista).toHaveClass('bg-superficie-elevada', 'z-60')
    expect(lista).not.toHaveClass('vidrio')
    expect(lista).toHaveAttribute('data-side', 'bottom')

    await user.click(screen.getByRole('option', { name: 'Opción B' }))
    expect(alCambiar).toHaveBeenLastCalledWith('b')
    expect(disparador).toHaveTextContent('Opción B')
    expect(disparador).toHaveFocus()

    await user.click(disparador)
    await user.click(await screen.findByRole('option', { name: 'Todas' }))
    expect(alCambiar).toHaveBeenLastCalledWith('')
    expect(disparador).toHaveTextContent('Todas')
  })

  it('hereda error accesible del Campo y respeta disabled', async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <Campo id="selector-prueba" etiqueta="Plan" error="Elija un plan.">
        <SelectorControlado />
      </Campo>,
    )

    const disparador = screen.getByRole('combobox', { name: 'Plan' })
    expect(disparador).toHaveAttribute('aria-invalid', 'true')
    expect(disparador).toHaveAccessibleDescription('Elija un plan.')

    rerender(
      <Campo id="selector-prueba" etiqueta="Plan">
        <SelectorControlado deshabilitado />
      </Campo>,
    )
    expect(disparador).toBeDisabled()
    await user.click(disparador)
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('mantiene desplazamiento en listas largas y se abre encima de un diálogo sin enviarlo', async () => {
    const user = userEvent.setup()
    const alEnviar = vi.fn((evento: React.FormEvent) => evento.preventDefault())
    const muchasOpciones = Array.from({ length: 40 }, (_, indice) => ({
      valor: `op-${indice + 1}`,
      etiqueta: `Opción ${indice + 1}`,
    }))

    render(
      <Dialog open onOpenChange={() => {}}>
        <DialogContent>
          <DialogTitle>Formulario</DialogTitle>
          <DialogDescription>Seleccione un elemento</DialogDescription>
          <form onSubmit={alEnviar}>
            <Campo id="selector-prueba" etiqueta="Entidad">
              <SelectorControlado opciones={muchasOpciones} />
            </Campo>
          </form>
        </DialogContent>
      </Dialog>,
    )

    const disparador = screen.getByRole('combobox', { name: 'Entidad' })
    await user.click(disparador)
    const lista = await screen.findByRole('listbox')
    expect(lista).toHaveClass('z-60', 'overflow-hidden')
    expect(lista.querySelector('[data-radix-select-viewport]')).toHaveClass('overflow-y-auto')

    // Escape cierra solo el desplegable y no dispara envío del formulario.
    await user.keyboard('{Escape}')
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument())
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(alEnviar).not.toHaveBeenCalled()

    // Doble toque/clic rápido y selección por teclado funcionan sin enviar el formulario.
    await user.dblClick(disparador)
    expect(alEnviar).not.toHaveBeenCalled()
    await user.keyboard('{ArrowDown}{Enter}')
    expect(alEnviar).not.toHaveBeenCalled()
  })

  it('traduce la opción vacía al valor interno y de regreso', () => {
    expect(valorParaSelect('')).toBe(VALOR_SELECT_VACIO)
    expect(valorDesdeSelect(VALOR_SELECT_VACIO)).toBe('')
    expect(valorParaSelect('activo')).toBe('activo')
    expect(valorDesdeSelect('activo')).toBe('activo')
  })
})
