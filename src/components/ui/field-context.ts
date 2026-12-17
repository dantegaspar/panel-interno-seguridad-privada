import { createContext, useContext } from 'react'

/** Lo que el `Campo` indica a su control: qué mensaje lo describe y si está en error. */
export interface FieldState {
  invalid: boolean
  /** Id del mensaje de error o de ayuda que describe al control, si hay alguno visible. */
  descriptionId?: string
}

export const FieldContext = createContext<FieldState | null>(null)

/**
 * Atributos de accesibilidad que un control hereda del `Campo` que lo envuelve.
 * Fuera de un `Campo` no agrega nada; los atributos explícitos del control siempre ganan.
 */
export function useFieldAttributes() {
  const field = useContext(FieldContext)
  if (!field) return {}
  return {
    'aria-invalid': field.invalid || undefined,
    'aria-describedby': field.descriptionId,
  }
}
