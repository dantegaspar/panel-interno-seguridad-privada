import { Link, Outlet, useMatches } from '@tanstack/react-router'
import { LogOut, ShieldCheck } from 'lucide-react'
import { useRef } from 'react'

import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { useTranslation } from '@/lib/i18n'
import { Button } from '@/components/ui/button'
import { ContextoSeccionDePrueba, IconoDatosDePrueba } from '@/components/patterns/datos-de-prueba'

import { navegacionVisible, seccionDePrueba } from './navegacion'
import { useSalir } from './use-salir'

/** El marco de las pantallas con sesión: menú según los papeles de la persona, barra superior y contenido. */
export function ShellEmpresa() {
  const { t } = useTranslation(['shell', 'navegacion', 'comun'])
  const { data: sesion } = useSesion()
  const salir = useSalir()
  const botonSalir = useRef<HTMLButtonElement>(null)
  const seccionActual = useMatches({ select: (matches) => matches.at(-1)?.staticData.seccion })
  const papeles = sesion?.personal.papeles ?? []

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
        {navegacionVisible(papeles).map(({ seccion, a, icono: Icono }) => (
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
        <header className="flex h-14 items-center justify-end gap-3 border-b border-borde bg-superficie px-6">
          <span className="text-sm text-texto-suave">{sesion?.personal.nombre}</span>
          <Button ref={botonSalir} variant="ghost" size="sm" onClick={() => void salir(botonSalir.current)}>
            <LogOut aria-hidden />
            {t('comun:acciones.salir')}
          </Button>
        </header>
        <main id="contenido" className="flex-1 p-6">
          <ContextoSeccionDePrueba.Provider value={seccionDePrueba(seccionActual)}>
            <Outlet />
          </ContextoSeccionDePrueba.Provider>
        </main>
      </div>
    </div>
  )
}
