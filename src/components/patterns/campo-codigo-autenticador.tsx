import { REGEXP_ONLY_DIGITS } from 'input-otp'
import type { Ref } from 'react'
import type { UseFormRegisterReturn } from 'react-hook-form'

import { Campo } from '@/components/patterns/formulario'
import { Input } from '@/components/ui/input'
import { InputOTP, InputOTPGroup, InputOTPSlot } from '@/components/ui/input-otp'

/** Los dígitos del código de la aplicación de autenticación: la única definición de la regla. */
export const DIGITOS_CODIGO_AUTENTICADOR = 6

/** El código del autenticador: exactamente seis dígitos, sin espacios. */
export const REGEXP_CODIGO_AUTENTICADOR = new RegExp(`^\\d{${DIGITOS_CODIGO_AUTENTICADOR}}$`)

interface CampoCodigoAutenticadorProps {
  registro: UseFormRegisterReturn
  error?: string
  etiqueta: string
  ayuda: string
}

/** El código del autenticador de quien hace el cambio, en un campo de texto; cada pantalla pone sus textos. */
export function CampoCodigoAutenticador({ registro, error, etiqueta, ayuda }: CampoCodigoAutenticadorProps) {
  return (
    <Campo id="codigo-autenticador" etiqueta={etiqueta} ayuda={ayuda} error={error} requerido>
      <Input
        id="codigo-autenticador"
        inputMode="numeric"
        maxLength={DIGITOS_CODIGO_AUTENTICADOR}
        autoComplete="one-time-code"
        className="cifras tracking-widest"
        {...registro}
      />
    </Campo>
  )
}

interface CasillasCodigoAutenticadorProps {
  id: string
  /** Para poder enfocar el campo desde el formulario. */
  ref?: Ref<HTMLInputElement>
  value: string
  onChange: (valor: string) => void
  onBlur?: () => void
  /** Se llama con el último dígito, para enviar el formulario sin un clic más. */
  onComplete?: () => void
  invalido?: boolean
}

/** Las casillas del código de la aplicación de autenticación, controladas por el formulario. */
export function CasillasCodigoAutenticador({
  id,
  ref,
  value,
  onChange,
  onBlur,
  onComplete,
  invalido,
}: CasillasCodigoAutenticadorProps) {
  return (
    <InputOTP
      id={id}
      ref={ref}
      maxLength={DIGITOS_CODIGO_AUTENTICADOR}
      pattern={REGEXP_ONLY_DIGITS}
      value={value}
      onChange={onChange}
      onBlur={onBlur}
      onComplete={onComplete}
      aria-invalid={invalido || undefined}
      containerClassName="justify-center"
    >
      <InputOTPGroup>
        {Array.from({ length: DIGITOS_CODIGO_AUTENTICADOR }, (_, indice) => (
          <InputOTPSlot key={indice} index={indice} />
        ))}
      </InputOTPGroup>
    </InputOTP>
  )
}
