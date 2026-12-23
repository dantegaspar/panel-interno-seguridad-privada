import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useForm } from 'react-hook-form'
import { describe, expect, it } from 'vitest'

import { ApiError } from '@/lib/api/http/api-error'
import { i18n } from '@/lib/i18n'
import { createApiError } from '@/lib/testing/problems'

import type { ApiFieldErrorOptions } from './form-api-errors'
import { esCodigoInvalido, useErroresFormularioCodigo } from './use-errores-formulario-codigo'

interface DatosPrueba {
  correo: string
  telefono: string
  texto: string
  codigo: string
}

const OPCIONES: ApiFieldErrorOptions<DatosPrueba> = {
  fields: ['correo', 'telefono', 'texto', 'codigo'],
  fieldMap: { 'motivo.texto': 'texto' },
}

function FormularioPrueba({
  isPending,
  isError,
  error,
}: {
  isPending: boolean
  isError: boolean
  error: unknown
}) {
  const formulario = useForm<DatosPrueba>({
    defaultValues: { correo: 'ana@empresa.mx', telefono: '2221234567', texto: '', codigo: '' },
  })
  const errorGeneral = useErroresFormularioCodigo(formulario, { isPending, isError, error }, OPCIONES)
  const { errors } = formulario.formState

  return (
    <form>
      {errorGeneral ? <p role="alert">{errorGeneral}</p> : null}
      <fieldset disabled={isPending}>
        <input aria-label="Correo" {...formulario.register('correo')} />
        {errors.correo ? <span>{errors.correo.message}</span> : null}
        <input aria-label="Teléfono" {...formulario.register('telefono')} />
        {errors.telefono ? <span>{errors.telefono.message}</span> : null}
        <input aria-label="Texto" {...formulario.register('texto')} />
        {errors.texto ? <span>{errors.texto.message}</span> : null}
        <input aria-label="Código" {...formulario.register('codigo')} />
        {errors.codigo ? <span>{errors.codigo.message}</span> : null}
      </fieldset>
    </form>
  )
}

describe('esCodigoInvalido', () => {
  it('solo devuelve true para un ApiError con slug codigo-invalido', () => {
    expect(esCodigoInvalido(createApiError(401, 'codigo-invalido'))).toBe(true)
    expect(esCodigoInvalido(createApiError(422, 'validacion'))).toBe(false)
    expect(esCodigoInvalido(new Error('codigo-invalido'))).toBe(false)
    expect(esCodigoInvalido(null)).toBe(false)
  })
})

describe('useErroresFormularioCodigo', () => {
  it('vacía el código, muestra el error y lo enfoca cuando el fieldset se reactiva tras codigo-invalido', async () => {
    const error = createApiError(401, 'codigo-invalido', { detail: 'El código no es válido.' })
    const user = userEvent.setup()
    const { rerender } = render(<FormularioPrueba isPending={false} isError={false} error={null} />)
    const campoCodigo = screen.getByLabelText('Código')
    await user.type(campoCodigo, '123456')

    rerender(<FormularioPrueba isPending isError={false} error={null} />)
    rerender(<FormularioPrueba isPending={false} isError error={error} />)

    await waitFor(() => expect(campoCodigo).toHaveFocus())
    expect(campoCodigo).toHaveValue('')
    expect(screen.getByText('El código no es válido.')).toBeInTheDocument()
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('enfoca el teléfono tras un 422 con error en telefono y vacía el código', async () => {
    const error = createApiError(422, 'validacion', {
      errores: [{ campo: 'telefono', mensaje: 'El teléfono ya está registrado.' }],
    })
    const user = userEvent.setup()
    const { rerender } = render(<FormularioPrueba isPending={false} isError={false} error={null} />)
    await user.type(screen.getByLabelText('Código'), '123456')

    rerender(<FormularioPrueba isPending isError={false} error={null} />)
    rerender(<FormularioPrueba isPending={false} isError error={error} />)

    await waitFor(() => expect(screen.getByLabelText('Teléfono')).toHaveFocus())
    expect(screen.getByText('El teléfono ya está registrado.')).toBeInTheDocument()
    expect(screen.getByLabelText('Código')).toHaveValue('')
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('prefiere otro campo con error sobre el código y respeta el orden devuelto por el API', async () => {
    const error = createApiError(422, 'validacion', {
      errores: [
        { campo: 'codigo', mensaje: 'Código vencido.' },
        { campo: 'telefono', mensaje: 'Teléfono inválido.' },
        { campo: 'correo', mensaje: 'Correo inválido.' },
      ],
    })
    const { rerender } = render(<FormularioPrueba isPending isError={false} error={null} />)

    rerender(<FormularioPrueba isPending={false} isError error={error} />)

    await waitFor(() => expect(screen.getByLabelText('Teléfono')).toHaveFocus())
    expect(screen.getByText('Código vencido.')).toBeInTheDocument()
    expect(screen.getByText('Teléfono inválido.')).toBeInTheDocument()
    expect(screen.getByText('Correo inválido.')).toBeInTheDocument()
  })

  it('usa fieldMap para enfocar el campo correspondiente del formulario', async () => {
    const error = createApiError(422, 'validacion', {
      errores: [{ campo: 'motivo.texto', mensaje: 'Explique el motivo.' }],
    })
    const { rerender } = render(<FormularioPrueba isPending isError={false} error={null} />)

    rerender(<FormularioPrueba isPending={false} isError error={error} />)

    await waitFor(() => expect(screen.getByLabelText('Texto')).toHaveFocus())
    expect(screen.getByText('Explique el motivo.')).toBeInTheDocument()
  })

  it('con un error sin campos del formulario, enfoca el código y devuelve el aviso general', async () => {
    const error = createApiError(500, 'error-interno')
    const user = userEvent.setup()
    const { rerender } = render(<FormularioPrueba isPending={false} isError={false} error={null} />)
    await user.type(screen.getByLabelText('Código'), '123456')

    rerender(<FormularioPrueba isPending isError={false} error={null} />)
    rerender(<FormularioPrueba isPending={false} isError error={error} />)

    await waitFor(() => expect(screen.getByLabelText('Código')).toHaveFocus())
    expect(screen.getByLabelText('Código')).toHaveValue('')
    expect(screen.getByRole('alert')).toHaveTextContent(i18n.t('comun:errores.errorServidor'))
  })

  it('ignora errores por campo que no vienen del API y enfoca el código', async () => {
    const error = new ApiError(422, {
      type: 'about:blank',
      errores: [{ campo: 'telefono', mensaje: 'rule 942100' }],
    })
    const { rerender } = render(<FormularioPrueba isPending isError={false} error={null} />)

    rerender(<FormularioPrueba isPending={false} isError error={error} />)

    await waitFor(() => expect(screen.getByLabelText('Código')).toHaveFocus())
    expect(screen.queryByText('rule 942100')).not.toBeInTheDocument()
    expect(screen.getByRole('alert')).toHaveTextContent(i18n.t('comun:estados.errorGenerico'))
  })

  it('no vuelve a vaciar el código cuando el componente se redibuja con el mismo error', async () => {
    const error = createApiError(401, 'codigo-invalido', { detail: 'El código no es válido.' })
    const user = userEvent.setup()
    const { rerender } = render(<FormularioPrueba isPending isError={false} error={null} />)

    rerender(<FormularioPrueba isPending={false} isError error={error} />)
    const campoCodigo = screen.getByLabelText('Código')
    await waitFor(() => expect(campoCodigo).toHaveFocus())

    await user.type(campoCodigo, '654321')
    rerender(<FormularioPrueba isPending={false} isError error={error} />)

    expect(campoCodigo).toHaveValue('654321')
  })
})
