import { OTPInput, OTPInputContext } from 'input-otp'
import { useContext, type ComponentProps } from 'react'

import { cn } from '@/utils/cn'

/**
 * Código de un solo uso (shadcn "Input OTP" sobre input-otp): una casilla por dígito, pegado permitido,
 * `autocomplete="one-time-code"` y teclado numérico. El control real es un solo input accesible.
 */
export function InputOTP({ className, containerClassName, ...props }: ComponentProps<typeof OTPInput>) {
  return (
    <OTPInput
      containerClassName={cn('flex items-center gap-2 has-disabled:opacity-50', containerClassName)}
      className={cn('disabled:cursor-not-allowed', className)}
      inputMode="numeric"
      autoComplete="one-time-code"
      spellCheck={false}
      {...props}
    />
  )
}

export function InputOTPGroup({ className, ...props }: ComponentProps<'div'>) {
  return <div className={cn('flex items-center gap-1.5', className)} {...props} />
}

export function InputOTPSlot({ index, className, ...props }: ComponentProps<'div'> & { index: number }) {
  const contexto = useContext(OTPInputContext)
  const casilla = contexto.slots[index]
  return (
    <div
      data-active={casilla?.isActive || undefined}
      className={cn(
        'cifras relative flex h-12 w-10 items-center justify-center rounded-lg border border-borde-fuerte bg-superficie text-xl font-semibold text-texto transition-[border-color,box-shadow] duration-(--mov-rapido)',
        'data-[active]:border-marca data-[active]:ring-2 data-[active]:ring-marca/30',
        className,
      )}
      {...props}
    >
      {casilla?.char}
    </div>
  )
}
