import { useEffect, useRef } from 'react'
import type { FieldPath, FieldValues, UseFormReturn } from 'react-hook-form'

import { ApiError, getErrorMessage } from '@/lib/api/client'
import { classifyError } from '@/lib/api/errors'

import { applyApiFieldErrors, getGeneralApiErrors, type ApiFieldErrorOptions } from './form-api-errors'

interface MutacionConError {
  isPending: boolean
  isError: boolean
  error: unknown
}

export function esCodigoInvalido(error: unknown): boolean {
  return error instanceof ApiError && error.slug === 'codigo-invalido'
}

/**
 * Tras un rechazo del API en un formulario con código del autenticador, espera a que la mutación termine
 * (cuando el `fieldset` vuelve a estar activo) para vaciar el código, repartir los errores por campo y
 * enfocar el primer campo con error; al código solo si ningún otro campo tiene error. Devuelve el error
 * general listo para `FormularioDialogo`.
 */
export function useErroresFormularioCodigo<FormValues extends FieldValues & { codigo: string }>(
  formulario: UseFormReturn<FormValues>,
  mutacion: MutacionConError,
  opciones: ApiFieldErrorOptions<FormValues>,
): string {
  const { resetField, setError, setFocus } = formulario
  const { isPending, isError, error } = mutacion
  const opcionesRef = useRef(opciones)

  useEffect(() => {
    opcionesRef.current = opciones
  }, [opciones])

  useEffect(() => {
    if (isPending || !isError) return
    const campoCodigo = 'codigo' as FieldPath<FormValues>
    // El código sirve una sola vez: se vacía antes de fijar los errores para no borrar el suyo.
    resetField(campoCodigo)
    if (esCodigoInvalido(error)) {
      setError(campoCodigo, { message: getErrorMessage(error) })
      setFocus(campoCodigo)
      return
    }
    applyApiFieldErrors(error, setError, opcionesRef.current)
    setFocus(elegirCampoParaEnfocar(error, opcionesRef.current))
  }, [isPending, isError, error, resetField, setError, setFocus])

  if (!isError) return ''
  return esCodigoInvalido(error) ? '' : getGeneralApiErrors(error, opciones).join('\n')
}

function obtenerCampoConError<FormValues extends FieldValues>(
  campo: string,
  { fields, fieldMap = {} }: ApiFieldErrorOptions<FormValues>,
): FieldPath<FormValues> | undefined {
  if (Object.hasOwn(fieldMap, campo)) return fieldMap[campo]
  return fields.find((field) => field === campo)
}

function elegirCampoParaEnfocar<FormValues extends FieldValues & { codigo: string }>(
  error: unknown,
  opciones: ApiFieldErrorOptions<FormValues>,
): FieldPath<FormValues> {
  const campoCodigo = 'codigo' as FieldPath<FormValues>
  if (!(error instanceof ApiError) || classifyError(error) !== 'api') return campoCodigo
  for (const { campo } of error.fieldErrors) {
    const field = obtenerCampoConError(campo, opciones)
    if (field && field !== campoCodigo) return field
  }
  return campoCodigo
}
