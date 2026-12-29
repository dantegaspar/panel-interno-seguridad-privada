import type { QueryClient } from '@tanstack/react-query'
import { QueryClientProvider } from '@tanstack/react-query'
import { MotionConfig } from 'motion/react'
import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'
import { Toaster } from 'sonner'

import { useTranslation } from '@/lib/i18n'
import { applyTheme, useUiPreferences } from '@/stores/preferences'
import { toastIcons } from '@/components/ui/toast-icons'
import { TooltipProvider } from '@/components/ui/tooltip'

interface AppProvidersProps {
  queryClient: QueryClient
  children: ReactNode
}

/** Todo lo global de la aplicación en un solo lugar: datos, tema, animación y avisos. */
export function AppProviders({ queryClient, children }: AppProvidersProps) {
  useVisualPreferences()
  const { t } = useTranslation('comun')
  const theme = useUiPreferences((state) => state.theme)

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <TooltipProvider delayDuration={300}>
          {children}
          <Toaster
            theme={theme}
            customAriaLabel={t('avisos.region')}
            position="top-right"
            // Debajo de la barra superior flotante (12 px de margen + 56 px de alto + 12 px), para no tapar la cuenta.
            offset={{ top: 80 }}
            mobileOffset={{ top: 80 }}
            richColors
            closeButton
            icons={toastIcons}
            toastOptions={{
              duration: 6000,
              classNames: { error: 'aviso-error' },
              closeButtonAriaLabel: t('avisos.cerrar'),
            }}
          />
        </TooltipProvider>
      </MotionConfig>
    </QueryClientProvider>
  )
}

/**
 * Aplica el tema (claro, oscuro o el del sistema) y la densidad de las tablas que la persona eligió. El tema se pone
 * sin transición al cargar; después, cada cambio (de la persona o del sistema) funde un tema con el otro.
 */
function useVisualPreferences() {
  const theme = useUiPreferences((state) => state.theme)
  const density = useUiPreferences((state) => state.density)
  const loaded = useRef(false)

  useEffect(() => {
    applyTheme(theme, { animate: loaded.current })
    loaded.current = true
    if (theme !== 'system') return
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const reapply = () => applyTheme('system', { animate: true })
    mediaQuery.addEventListener('change', reapply)
    return () => mediaQuery.removeEventListener('change', reapply)
  }, [theme])

  useEffect(() => {
    document.documentElement.dataset.density = density
  }, [density])
}
