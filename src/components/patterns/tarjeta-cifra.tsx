import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/utils/cn'
import { Card } from '@/components/ui/card'

import type { TonoEstado } from './chip-estado'

const CLASES_ICONO: Record<TonoEstado, string> = {
  neutro: 'bg-fondo text-texto-suave',
  exito: 'bg-success-suave text-success-texto',
  aviso: 'bg-alert-suave text-alert-texto',
  peligro: 'bg-danger-suave text-danger-texto',
  info: 'bg-info-suave text-info-texto',
  marca: 'bg-marca-suave text-marca-texto',
}

interface TarjetaCifraProps {
  etiqueta: ReactNode
  valor: ReactNode
  detalle?: ReactNode
  icono: LucideIcon
  tono?: TonoEstado
  className?: string
}

/** Una cifra que se lee de un vistazo: qué es, cuánto y, debajo, el contexto que ayuda a decidir. */
export function TarjetaCifra({
  etiqueta,
  valor,
  detalle,
  icono: Icono,
  tono = 'neutro',
  className,
}: TarjetaCifraProps) {
  return (
    <Card className={cn('flex items-start gap-4 p-5', className)}>
      <span
        className={cn('flex size-10 shrink-0 items-center justify-center rounded-xl', CLASES_ICONO[tono])}
      >
        <Icono className="size-5" aria-hidden />
      </span>
      <div className="flex min-w-0 flex-col gap-0.5">
        <span className="text-sm text-texto-suave">{etiqueta}</span>
        <span className="cifras text-2xl font-semibold tracking-tight">{valor}</span>
        {detalle ? <span className="text-xs text-texto-tenue">{detalle}</span> : null}
      </div>
    </Card>
  )
}
