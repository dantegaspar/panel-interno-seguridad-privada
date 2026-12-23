import type { FieldPath, FieldValues, UseFormSetError } from 'react-hook-form'

import { ApiError, getErrorMessage } from '@/lib/api/client'
import { classifyError } from '@/lib/api/errors'

export interface ApiFieldErrorOptions<FormValues extends FieldValues> {
  /** Campos del formulario, con puntos para los anidados (`domicilio.codigoPostal`); se comparan completos. */
  fields: readonly FieldPath<FormValues>[]
  /** `campo` del API → campo del formulario cuando se llaman distinto; vive con el traductor de la entidad. */
  fieldMap?: Partial<Record<string, FieldPath<FormValues>>>
}

/** Pone en cada campo su primer mensaje; lo que no tiene campo (incluido `body`) va a `generalMessages`. */
export function applyApiFieldErrors<FormValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<FormValues>,
  options: ApiFieldErrorOptions<FormValues>,
): { generalMessages: string[] } {
  const { fieldMessages, generalMessages } = distributeApiErrors(error, options)
  for (const [field, message] of fieldMessages) setError(field, { message })
  return { generalMessages }
}

/** Lo mismo, sin tocar el formulario, para calcular el aviso general al dibujar. */
export function getGeneralApiErrors<FormValues extends FieldValues>(
  error: unknown,
  options: ApiFieldErrorOptions<FormValues>,
): string[] {
  return distributeApiErrors(error, options).generalMessages
}

/**
 * Reparte un error entre los campos del formulario y el aviso general. Si el error no trae `errores`, el aviso
 * general es su mensaje.
 */
function distributeApiErrors<FormValues extends FieldValues>(
  error: unknown,
  options: ApiFieldErrorOptions<FormValues>,
) {
  const fieldMessages = new Map<FieldPath<FormValues>, string>()
  const generalMessages: string[] = []
  const violations = getViolations(error)
  if (error && violations.length === 0) generalMessages.push(getErrorMessage(error))
  for (const { campo, mensaje } of violations) {
    const field = findField(campo, options)
    if (!field) generalMessages.push(mensaje)
    else if (!fieldMessages.has(field)) fieldMessages.set(field, mensaje)
  }
  return { fieldMessages, generalMessages }
}

/** Los `errores` de un rechazo del API. Los de un intermediario o de una falla 5xx no se muestran. */
function getViolations(error: unknown) {
  return error instanceof ApiError && classifyError(error) === 'api' ? error.fieldErrors : []
}

/** El campo del formulario para un `campo` del API: por `fieldMap` o, si se llaman igual, por su ruta. */
function findField<FormValues extends FieldValues>(
  campo: string,
  { fields, fieldMap = {} }: ApiFieldErrorOptions<FormValues>,
): FieldPath<FormValues> | undefined {
  // `hasOwn`: un `campo` como `constructor` no puede caer en el prototipo del objeto.
  if (Object.hasOwn(fieldMap, campo)) return fieldMap[campo]
  return fields.find((field) => field === campo)
}
