import { cva, type VariantProps } from 'class-variance-authority'
import { AlertTriangle, CheckCircle2, Info, OctagonAlert } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'

import { cn } from '@/utils/cn'

const alertVariants = cva(
  'relative flex w-full gap-3 rounded-lg border p-4 text-sm [&>svg]:mt-0.5 [&>svg]:size-4 [&>svg]:shrink-0',
  {
    variants: {
      tone: {
        info: 'border-info/40 bg-info-suave text-info-texto',
        success: 'border-success/40 bg-success-suave text-success-texto',
        alert: 'border-alert/40 bg-alert-suave text-alert-texto',
        danger: 'border-danger/40 bg-danger-suave text-danger-texto',
      },
    },
    defaultVariants: { tone: 'info' },
  },
)

const iconByTone = {
  info: Info,
  success: CheckCircle2,
  alert: AlertTriangle,
  danger: OctagonAlert,
}

interface AlertProps extends Omit<ComponentProps<'div'>, 'title'>, VariantProps<typeof alertVariants> {
  title?: ReactNode
}

/** Aviso en línea. Siempre lleva ícono y texto: el color nunca es la única señal. */
export function Alert({ className, tone = 'info', title, children, ...props }: AlertProps) {
  const Icon = iconByTone[tone ?? 'info']
  return (
    <div
      role={tone === 'danger' ? 'alert' : 'status'}
      className={cn(alertVariants({ tone }), className)}
      {...props}
    >
      <Icon aria-hidden />
      <div className="flex flex-col gap-1">
        {title ? <p className="font-semibold">{title}</p> : null}
        <div className="text-current/90">{children}</div>
      </div>
    </div>
  )
}
