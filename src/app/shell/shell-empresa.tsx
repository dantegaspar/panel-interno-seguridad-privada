import { Outlet, useMatches } from '@tanstack/react-router'
import { Menu } from 'lucide-react'
import { useEffect, useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import { useUiPreferences } from '@/stores/preferences'
import { cn } from '@/utils/cn'
import { Button } from '@/components/ui/button'
import { ContextoSeccionDePrueba } from '@/components/patterns/datos-de-prueba'

import { MenuLateral } from './menu-lateral'
import { seccionDePrueba } from './navegacion'

const CAMPOS_DE_TEXTO = 'input, textarea, select'

function esCampoDeTexto(objetivo: EventTarget | null) {
  if (!(objetivo instanceof HTMLElement)) return false
  return objetivo.isContentEditable || objetivo.closest(CAMPOS_DE_TEXTO) !== null
}

/** Ctrl+B (Cmd+B en Mac) pliega o expande el menú, salvo mientras se escribe en un campo. */
function useAtajoPlegarMenu() {
  const alternarMenu = useUiPreferences((estado) => estado.toggleSidebar)
  useEffect(() => {
    function alPresionarTecla(evento: KeyboardEvent) {
      const esAtajo =
        (evento.ctrlKey || evento.metaKey) &&
        !evento.altKey &&
        !evento.shiftKey &&
        evento.key.toLowerCase() === 'b'
      if (!esAtajo || evento.defaultPrevented || esCampoDeTexto(evento.target)) return
      evento.preventDefault()
      alternarMenu()
    }
    window.addEventListener('keydown', alPresionarTecla)
    return () => window.removeEventListener('keydown', alPresionarTecla)
  }, [alternarMenu])
}

/**
 * El marco de las pantallas con sesión. El menú es un panel de vidrio que flota sobre el fondo, separado de los
 * bordes; el contenido corre por debajo y se ve desenfocado a través de él. En pantallas angostas el menú se
 * abre encima del contenido con el botón de la barra superior.
 */
export function ShellEmpresa() {
  const { t } = useTranslation('shell')
  const plegado = useUiPreferences((estado) => estado.sidebarCollapsed)
  const [abiertoEnMovil, setAbiertoEnMovil] = useState(false)
  const seccionActual = useMatches({ select: (matches) => matches.at(-1)?.staticData.seccion })
  useAtajoPlegarMenu()

  return (
    <div className="fondo-aurora min-h-dvh bg-fixed text-texto">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-superficie focus:px-3 focus:py-2"
      >
        {t('saltarAlContenido')}
      </a>

      <MenuLateral
        plegado={plegado}
        className={cn(
          'fixed inset-y-3 left-3 z-40 max-md:hidden',
          'transition-[width] duration-(--mov-entrada) ease-(--mov-curva-entrada)',
          plegado ? 'w-[4.5rem]' : 'w-64',
        )}
      />

      {abiertoEnMovil ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button
            type="button"
            aria-label={t('lateral.cerrarMenu')}
            className="absolute inset-0 bg-texto/20"
            onClick={() => setAbiertoEnMovil(false)}
          />
          <MenuLateral
            plegado={false}
            alNavegar={() => setAbiertoEnMovil(false)}
            className="absolute inset-y-3 left-3 w-64"
          />
        </div>
      ) : null}

      <div
        className={cn(
          'flex min-h-dvh min-w-0 flex-col transition-[padding] duration-(--mov-entrada) ease-(--mov-curva-entrada)',
          plegado ? 'md:pl-[calc(4.5rem+1.5rem)]' : 'md:pl-[calc(16rem+1.5rem)]',
        )}
      >
        <header className="flex h-14 items-center px-4 md:hidden">
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('lateral.abrirMenu')}
            aria-expanded={abiertoEnMovil}
            onClick={() => setAbiertoEnMovil(true)}
          >
            <Menu aria-hidden />
          </Button>
          <span className="text-sm font-semibold">{t('producto')}</span>
        </header>
        <main
          id="contenido"
          className="@container mx-auto w-full max-w-7xl flex-1 px-4 pb-10 md:px-6 md:pt-6"
        >
          <ContextoSeccionDePrueba.Provider value={seccionDePrueba(seccionActual)}>
            <Outlet />
          </ContextoSeccionDePrueba.Provider>
        </main>
      </div>
    </div>
  )
}
