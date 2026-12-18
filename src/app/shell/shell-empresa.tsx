import { Outlet, useMatches } from '@tanstack/react-router'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import { useUiPreferences } from '@/stores/preferences'
import { cn } from '@/utils/cn'
import { drawerLeft, pageEnter, scrimFade } from '@/components/motion/variants'
import { ContextoSeccionDePrueba } from '@/components/patterns/datos-de-prueba'

import { useAtajo } from './atajos'
import { BarraSuperior } from './barra-superior'
import { MenuLateral } from './menu-lateral'
import { seccionDePrueba } from './navegacion'

/**
 * El marco de las pantallas con sesión. El menú es un panel de vidrio que flota sobre el fondo, separado de los
 * bordes; el contenido corre por debajo y se ve desenfocado a través de él. En pantallas angostas el menú se
 * abre encima del contenido con el botón de la barra superior, como un cajón que entra y sale por la izquierda. La
 * barra también es de vidrio y se queda arriba al desplazar. Cada pantalla nueva aparece fundiéndose: confirma el
 * cambio sin hacer esperar.
 */
export function ShellEmpresa() {
  const { t } = useTranslation('shell')
  const plegado = useUiPreferences((estado) => estado.sidebarCollapsed)
  const [abiertoEnMovil, setAbiertoEnMovil] = useState(false)
  const seccionActual = useMatches({ select: (matches) => matches.at(-1)?.staticData.seccion })
  const rutaActual = useMatches({ select: (matches) => matches.at(-1)?.routeId })
  const alternarMenu = useUiPreferences((estado) => estado.toggleSidebar)
  useAtajo('b', alternarMenu)

  return (
    <div className="fondo-ambiente min-h-dvh text-texto">
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-superficie focus:px-3 focus:py-2"
      >
        {t('saltarAlContenido')}
      </a>

      <MenuLateral
        plegado={plegado}
        plegable
        className={cn(
          'fixed inset-y-3 left-3 z-40 max-md:hidden',
          'transition-[width] duration-(--mov-entrada) ease-(--mov-curva-entrada)',
          plegado ? 'w-[4.5rem]' : 'w-64',
        )}
      />

      <AnimatePresence>
        {abiertoEnMovil ? (
          <motion.div
            key="menu-movil"
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="fixed inset-0 z-40 md:hidden"
          >
            <motion.button
              type="button"
              variants={scrimFade}
              aria-label={t('lateral.cerrarMenu')}
              className="absolute inset-0 bg-texto/20"
              onClick={() => setAbiertoEnMovil(false)}
            />
            <motion.div variants={drawerLeft} className="absolute inset-y-3 left-3 w-64">
              <MenuLateral
                plegado={false}
                alNavegar={() => setAbiertoEnMovil(false)}
                className="vidrio-sobre-contenido h-full"
              />
            </motion.div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <div
        className={cn(
          'flex min-h-dvh min-w-0 flex-col transition-[padding] duration-(--mov-entrada) ease-(--mov-curva-entrada)',
          plegado ? 'md:pl-[calc(4.5rem+1.5rem)]' : 'md:pl-[calc(16rem+1.5rem)]',
        )}
      >
        <BarraSuperior
          seccionActual={seccionActual}
          abiertoEnMovil={abiertoEnMovil}
          alAbrirMenuMovil={() => setAbiertoEnMovil(true)}
          className="sticky top-3 z-30 mx-3 mt-3 md:mr-3 md:ml-0"
        />
        <main id="contenido" className="@container mx-auto w-full max-w-7xl flex-1 px-4 pt-6 pb-10 md:px-6">
          <ContextoSeccionDePrueba.Provider value={seccionDePrueba(seccionActual)}>
            <motion.div key={rutaActual} variants={pageEnter} initial="hidden" animate="visible">
              <Outlet />
            </motion.div>
          </ContextoSeccionDePrueba.Provider>
        </main>
      </div>
    </div>
  )
}
