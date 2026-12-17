import { Loader2 } from 'lucide-react'

import { cn } from '@/utils/cn'

/**
 * Indicador giratorio de una espera: el del botón con `loading` y el de la capa de espera global.
 * Decorativo: quien lo usa dice con texto qué se está esperando.
 */
export function LoadingSpinner({ className }: { className?: string }) {
  return (
    <span className="animate-capa-entra inline-flex" aria-hidden>
      <Loader2 className={cn('animate-spin', className)} />
    </span>
  )
}
