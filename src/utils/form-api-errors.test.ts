import type { UseFormSetError } from 'react-hook-form'
import { describe, expect, it, vi } from 'vitest'

import { ApiError } from '@/lib/api/http/api-error'
import { i18n } from '@/lib/i18n'
import { createApiError } from '@/lib/testing/problems'

import { applyApiFieldErrors, getGeneralApiErrors } from './form-api-errors'

interface Form {
  calle: string
  numero: string
  domicilio: { codigoPostal: string }
}

const OPTIONS = {
  fields: ['calle', 'numero', 'domicilio.codigoPostal'] as const,
  fieldMap: { numeroExterior: 'numero' as const },
}

function validation(...errores: [campo: string, mensaje: string][]) {
  return createApiError(422, 'validacion', {
    detail: 'Revise los datos.',
    errores: errores.map(([campo, mensaje]) => ({ campo, mensaje })),
  })
}

function apply(error: unknown) {
  const setError = vi.fn<UseFormSetError<Form>>()
  const { generalMessages } = applyApiFieldErrors<Form>(error, setError, OPTIONS)
  return { setError, generalMessages }
}

describe('applyApiFieldErrors', () => {
  it('pone el mensaje en el campo que indica `fieldMap`', () => {
    const { setError, generalMessages } = apply(validation(['numeroExterior', 'Ya existe']))

    expect(setError).toHaveBeenCalledExactlyOnceWith('numero', { message: 'Ya existe' })
    expect(generalMessages).toEqual([])
  })

  it('reconoce un campo anidado por su ruta con puntos', () => {
    const { setError } = apply(validation(['domicilio.codigoPostal', 'Debe tener 5 dígitos']))

    expect(setError).toHaveBeenCalledExactlyOnceWith('domicilio.codigoPostal', {
      message: 'Debe tener 5 dígitos',
    })
  })

  it('`fieldMap` manda aunque el formulario tenga un campo con ese nombre', () => {
    const setError = vi.fn<UseFormSetError<Form>>()

    applyApiFieldErrors<Form>(validation(['calle', 'Ya existe']), setError, {
      ...OPTIONS,
      fieldMap: { calle: 'numero' },
    })

    expect(setError).toHaveBeenCalledExactlyOnceWith('numero', { message: 'Ya existe' })
  })

  it('con todos los campos encontrados, no hay aviso general', () => {
    const { setError, generalMessages } = apply(
      validation(['calle', 'Es obligatoria'], ['numeroExterior', 'Ya existe']),
    )

    expect(setError).toHaveBeenCalledTimes(2)
    expect(generalMessages).toEqual([])
  })

  it.each(['colonia', 'body', 'constructor', 'domicilio'])(
    'el error de `%s`, que no es un campo del formulario, va al aviso general',
    (campo) => {
      const { setError, generalMessages } = apply(validation([campo, 'No es válido']))

      expect(setError).not.toHaveBeenCalled()
      expect(generalMessages).toEqual(['No es válido'])
    },
  )

  it('con dos mensajes para un campo, se queda con el primero', () => {
    const { setError, generalMessages } = apply(
      validation(['calle', 'Es obligatoria'], ['calle', 'Muy corta']),
    )

    expect(setError).toHaveBeenCalledExactlyOnceWith('calle', { message: 'Es obligatoria' })
    expect(generalMessages).toEqual([])
  })

  it('un 409 con `errores` marca el campo igual que un 422', () => {
    const { setError, generalMessages } = apply(
      createApiError(409, 'conflicto', { errores: [{ campo: 'numeroExterior', mensaje: 'Ya existe' }] }),
    )

    expect(setError).toHaveBeenCalledExactlyOnceWith('numero', { message: 'Ya existe' })
    expect(generalMessages).toEqual([])
  })

  it('un 409 sin `errores` lleva su `detail` al aviso general', () => {
    const { setError, generalMessages } = apply(
      createApiError(409, 'conflicto', { detail: 'La vivienda ya existe.' }),
    )

    expect(setError).not.toHaveBeenCalled()
    expect(generalMessages).toEqual(['La vivienda ya existe.'])
  })

  it('un 500 lleva al aviso general el texto de falla del servidor', () => {
    expect(apply(createApiError(500, 'error-interno')).generalMessages).toEqual([
      i18n.t('comun:errores.errorServidor'),
    ])
  })

  it('los `errores` de un rechazo que no es del API no se muestran ni marcan campos', () => {
    const { setError, generalMessages } = apply(
      new ApiError(422, {
        type: 'about:blank',
        detail: 'blocked by upstream',
        errores: [{ campo: 'calle', mensaje: 'rule 942100' }],
      }),
    )

    expect(setError).not.toHaveBeenCalled()
    expect(generalMessages).toEqual([i18n.t('comun:estados.errorGenerico')])
  })

  it('los `errores` de un 502 que no es del API no se muestran ni marcan campos', () => {
    const { setError, generalMessages } = apply(
      new ApiError(502, { type: 'about:blank', errores: [{ campo: 'body', mensaje: 'upstream timeout' }] }),
    )

    expect(setError).not.toHaveBeenCalled()
    expect(generalMessages).toEqual([i18n.t('comun:errores.sinConexion')])
  })

  it('un error que no es del API da el mensaje genérico y no marca campos', () => {
    const { setError, generalMessages } = apply(new Error('boom'))

    expect(setError).not.toHaveBeenCalled()
    expect(generalMessages).toEqual([i18n.t('comun:estados.errorGenerico')])
  })
})

describe('getGeneralApiErrors', () => {
  it('conserva todos los mensajes sin campo, en orden, y omite los que sí tienen campo', () => {
    const error = validation(
      ['body', 'Falta el cuerpo'],
      ['calle', 'Es obligatoria'],
      ['colonia', 'No existe'],
    )

    expect(getGeneralApiErrors<Form>(error, OPTIONS)).toEqual(['Falta el cuerpo', 'No existe'])
  })

  it('sin error no hay aviso', () => {
    expect(getGeneralApiErrors<Form>(null, OPTIONS)).toEqual([])
  })
})
