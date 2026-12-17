import { Link, Outlet, useMatches } from '@tanstack/react-router'
import { ShieldCheck } from 'lucide-react'

import { useTranslation } from '@/lib/i18n'
import { ContextoSeccionDePrueba, IconoDatosDePrueba } from '@/components/patterns/datos-de-prueba'

import { ELEMENTOS_NAVEGACION, seccionDePrueba } from './navegacion'

/** El marco de las pantallas internas: menú lateral, barra superior y contenido. */
export function ShellEmpresa() {
  const { t } = useTranslation(['shell', 'navegacion'])
  const seccionActual = useMatches({ select: (matches) => matches.at(-1)?.staticData.seccion })

  return (
    <div className="flex min-h-dvh bg-fondo text-texto">
      <a href="#contenido" className="sr-only focus:not-sr-only">
        {t('saltarAlContenido')}
      </a>
      <nav
        aria-label={t('lateral.menuPrincipal')}
        className="flex w-60 shrink-0 flex-col gap-1 border-r border-borde bg-superficie p-3"
      >
        <div className="mb-4 flex items-center gap-2 px-2">
          <span className="flex size-8 items-center justify-center rounded-lg bg-marca text-sobre-marca">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          <span className="text-sm font-semibold">{t('producto')}</span>
        </div>
        {ELEMENTOS_NAVEGACION.map(({ seccion, a, icono: Icono }) => (
          <Link
            key={seccion}
            to={a}
            activeOptions={{ exact: a === '/' }}
            className="flex items-center gap-2 rounded-md px-2 py-1.5 text-sm text-texto-suave hover:bg-fondo data-[status=active]:bg-marca-suave data-[status=active]:text-marca-texto"
          >
            <Icono className="size-4" aria-hidden />
            <span className="flex-1">{t(`navegacion:secciones.${seccion}`)}</span>
            {seccionDePrueba(seccion) ? <IconoDatosDePrueba /> : null}
          </Link>
        ))}
      </nav>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 items-center justify-end gap-3 border-b border-borde bg-superficie px-6" />
        <main id="contenido" className="flex-1 p-6">
          <ContextoSeccionDePrueba.Provider value={seccionDePrueba(seccionActual)}>
            <Outlet />
          </ContextoSeccionDePrueba.Provider>
        </main>
      </div>
    </div>
  )
}
