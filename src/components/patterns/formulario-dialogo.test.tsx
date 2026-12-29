import { QueryClient, QueryClientProvider, useMutation } from '@tanstack/react-query'
import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useForm } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'

import { Dialog, DialogContent } from '@/components/ui/dialog'

import { FormularioDialogo } from './formulario-dialogo'

function FormularioDePrueba({ guardar }: { guardar: (nombre: string) => Promise<void> }) {
  const formulario = useForm({ defaultValues: { nombre: '' } })
  const alta = useMutation({ mutationFn: guardar })
  return (
    <Dialog open>
      <DialogContent>
        <FormularioDialogo
          titulo="Alta"
          descripcion="Formulario de prueba"
          etiquetaEnviar="Guardar"
          alCancelar={() => {}}
          cargando={alta.isPending}
          onSubmit={formulario.handleSubmit(({ nombre }) => alta.mutate(nombre))}
        >
          <input aria-label="Nombre" {...formulario.register('nombre', { required: true })} />
        </FormularioDialogo>
      </DialogContent>
    </Dialog>
  )
}

function mostrar(guardar: (nombre: string) => Promise<void>) {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <FormularioDePrueba guardar={guardar} />
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

describe('FormularioDialogo', () => {
  it('manda la operación una sola vez aunque lleguen tres clics seguidos', async () => {
    const guardar = vi.fn<(nombre: string) => Promise<void>>(() => new Promise(() => {}))
    const usuario = mostrar(guardar)
    await usuario.type(screen.getByLabelText('Nombre'), 'Caseta norte')

    const boton = screen.getByRole('button', { name: 'Guardar' })
    act(() => {
      boton.click()
      boton.click()
      boton.click()
    })

    await waitFor(() => expect(boton).toBeDisabled())
    expect(guardar).toHaveBeenCalledTimes(1)
  })

  it('deja volver a enviar después de un campo inválido y después de un rechazo', async () => {
    const guardar = vi
      .fn<(nombre: string) => Promise<void>>()
      .mockRejectedValueOnce(new Error('rechazado'))
      .mockResolvedValue()
    const usuario = mostrar(guardar)

    await usuario.click(screen.getByRole('button', { name: 'Guardar' }))
    expect(guardar).not.toHaveBeenCalled()

    await usuario.type(screen.getByLabelText('Nombre'), 'Caseta norte')
    await usuario.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(1))

    await usuario.click(screen.getByRole('button', { name: 'Guardar' }))
    await waitFor(() => expect(guardar).toHaveBeenCalledTimes(2))
  })
})
