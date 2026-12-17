import { FlaskConical } from 'lucide-react'
import { createContext, useContext } from 'react'

import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

/**
 * Lo que el panel todavía no conecta con el API responde con datos de prueba (`src/mocks`). Se marca con un
 * matraz de laboratorio: en el menú, en el título de su página y en cada bloque o pestaña que los muestra.
 */
export function IconoDatosDePrueba({ className }: { className?: string }) {
  const { t } = useTranslation('patrones')
  return (
    <FlaskConical
      role="img"
      aria-label={t('estados.datosDePrueba.etiqueta')}
      className={cn('size-3.5 shrink-0 text-texto-suave', className)}
    />
  )
}

/** El matraz con su explicación al pasar el cursor o enfocarlo. */
export function MarcaDatosDePrueba({ className }: { className?: string }) {
  const { t } = useTranslation('patrones')
  // Trae su propio proveedor: la marca se usa también fuera del shell (pruebas e historias de una pantalla).
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <button type="button" className={cn('inline-flex rounded-sm', className)}>
            <IconoDatosDePrueba />
          </button>
        </TooltipTrigger>
        <TooltipContent className="max-w-xs">{t('estados.datosDePrueba.descripcion')}</TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

/** `true` dentro de una sección que el panel todavía no conecta: su encabezado lleva el matraz. */
export const ContextoSeccionDePrueba = createContext(false)

export function useSeccionDePrueba() {
  return useContext(ContextoSeccionDePrueba)
}
