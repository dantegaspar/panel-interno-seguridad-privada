import { Link } from '@tanstack/react-router'
import { Menu, PanelLeft, Search } from 'lucide-react'
import { lazy, Suspense, useCallback, useState } from 'react'

import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { useTranslation } from '@/lib/i18n'
import { useUiPreferences } from '@/stores/preferences'
import { cn } from '@/utils/cn'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Kbd, Separator } from '@/components/ui/misc'
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'

import { accesosVisibles } from './accesos'
import { ariaAtajo, useAtajo, useTextoAtajo } from './atajos'
import { Avisos } from './avisos'
import { MenuTema, MenuUsuario } from './menus-barra'
import type { ClaveSeccion } from './navegacion'

// El buscador (cmdk) se descarga la primera vez que se abre: no pesa en la carga inicial del sistema.
const Buscador = lazy(() => import('./buscador').then((modulo) => ({ default: modulo.Buscador })))

interface BarraSuperiorProps {
  plegado: boolean
  seccionActual: ClaveSeccion | undefined
  abiertoEnMovil: boolean
  alAbrirMenuMovil: () => void
  className?: string
}

/**
 * La barra de vidrio sobre el contenido (el "header" de los bloques de shadcn junto a `SidebarInset`): plegar el
 * menú, dónde está la persona, accesos rápidos y, a la derecha, buscar, avisos, tema y la cuenta con la salida.
 */
export function BarraSuperior({
  plegado,
  seccionActual,
  abiertoEnMovil,
  alAbrirMenuMovil,
  className,
}: BarraSuperiorProps) {
  const { t } = useTranslation('shell')
  return (
    <TooltipProvider delayDuration={200}>
      <header
        aria-label={t('barra.etiqueta')}
        className={cn('vidrio flex h-14 items-center gap-1 rounded-2xl px-2', className)}
      >
        <Button
          variant="ghost"
          size="icon"
          className="hover:bg-texto/5 md:hidden"
          aria-label={t('lateral.abrirMenu')}
          aria-expanded={abiertoEnMovil}
          onClick={alAbrirMenuMovil}
        >
          <Menu aria-hidden />
        </Button>
        <BotonPlegar plegado={plegado} />
        <Separator orientation="vertical" className="mx-1 h-5 bg-texto/15" />
        <Migas seccionActual={seccionActual} />
        <AccesosRapidos />
        <div className="ml-auto flex items-center gap-1">
          <BotonBuscar />
          <Avisos />
          <MenuTema />
          <MenuUsuario />
        </div>
      </header>
    </TooltipProvider>
  )
}

/** El disparador del menú lateral (el `SidebarTrigger` de shadcn): un solo ícono, lejos del de salir. */
function BotonPlegar({ plegado }: { plegado: boolean }) {
  const { t } = useTranslation('shell')
  const alternarMenu = useUiPreferences((estado) => estado.toggleSidebar)
  const atajo = useTextoAtajo('b')
  const etiqueta = plegado ? t('lateral.expandir') : t('lateral.plegar')
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="hover:bg-texto/5 max-md:hidden"
          aria-label={etiqueta}
          aria-keyshortcuts={ariaAtajo('b')}
          aria-expanded={!plegado}
          onClick={alternarMenu}
        >
          <PanelLeft aria-hidden />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{t('barra.conAtajo', { accion: etiqueta, atajo })}</TooltipContent>
    </Tooltip>
  )
}

function Migas({ seccionActual }: { seccionActual: ClaveSeccion | undefined }) {
  const { t } = useTranslation('navegacion')
  const enInicio = !seccionActual || seccionActual === 'inicio'
  return (
    <Breadcrumb className="min-w-0">
      <BreadcrumbList className="flex-nowrap">
        <BreadcrumbItem className={cn(!enInicio && 'max-sm:hidden')}>
          {enInicio ? (
            <BreadcrumbPage>{t('secciones.inicio')}</BreadcrumbPage>
          ) : (
            <BreadcrumbLink asChild>
              <Link to="/">{t('secciones.inicio')}</Link>
            </BreadcrumbLink>
          )}
        </BreadcrumbItem>
        {enInicio ? null : (
          <>
            <BreadcrumbSeparator className="max-sm:hidden" />
            <BreadcrumbItem className="min-w-0">
              <BreadcrumbPage className="truncate">{t(`secciones.${seccionActual}`)}</BreadcrumbPage>
            </BreadcrumbItem>
          </>
        )}
      </BreadcrumbList>
    </Breadcrumb>
  )
}

/** Lo que más se hace en el día, agrupado por área: un menú de navegación de shadcn que se abre en columnas. */
function AccesosRapidos() {
  const { t } = useTranslation('shell')
  const { data: sesion } = useSesion()
  const grupos = accesosVisibles(sesion?.personal.papeles ?? [])
  if (grupos.length === 0) return null
  return (
    <NavigationMenu className="ml-3 max-lg:hidden">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger className="bg-transparent">
            {t('barra.accesosRapidos')}
          </NavigationMenuTrigger>
          <NavigationMenuContent>
            <div className={cn('grid w-max gap-x-2 gap-y-3 p-1', grupos.length > 1 && 'grid-cols-2')}>
              {grupos.map(([grupo, accesos]) => (
                <section key={grupo} aria-labelledby={`acceso-${grupo}`} className="w-64">
                  <h2 id={`acceso-${grupo}`} className="px-2.5 pb-1 text-xs font-medium text-texto-tenue">
                    {t(`barra.grupos.${grupo}`)}
                  </h2>
                  <ul>
                    {accesos.map(({ clave, a, icono: Icono }) => (
                      <li key={clave}>
                        <NavigationMenuLink asChild>
                          <Link to={a} className="flex-row items-start gap-3">
                            <Icono className="mt-0.5 size-4 shrink-0 text-marca-texto" aria-hidden />
                            <span className="flex flex-col gap-0.5">
                              <span className="font-medium">{t(`barra.accesos.${clave}.titulo`)}</span>
                              <span className="text-xs text-texto-suave">
                                {t(`barra.accesos.${clave}.descripcion`)}
                              </span>
                            </span>
                          </Link>
                        </NavigationMenuLink>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          </NavigationMenuContent>
        </NavigationMenuItem>
      </NavigationMenuList>
    </NavigationMenu>
  )
}

function BotonBuscar() {
  const { t } = useTranslation('shell')
  const [abierto, setAbierto] = useState(false)
  const [usado, setUsado] = useState(false)
  const abrir = useCallback(() => {
    setUsado(true)
    setAbierto(true)
  }, [])
  useAtajo('k', abrir, { enCampos: true })
  const atajo = useTextoAtajo('k')
  return (
    <>
      <Button
        variant="ghost"
        className="h-9 gap-2 px-2.5 text-texto-suave hover:bg-texto/5 sm:min-w-44 sm:justify-start sm:border sm:border-texto/10"
        aria-label={t('barra.buscador.abrir')}
        aria-keyshortcuts={ariaAtajo('k')}
        onClick={abrir}
      >
        <Search aria-hidden />
        <span className="flex-1 text-left font-normal max-sm:hidden">{t('barra.buscador.boton')}</span>
        <span className="max-sm:hidden">
          <Kbd>{atajo}</Kbd>
        </span>
      </Button>
      {usado ? (
        <Suspense fallback={null}>
          <Buscador abierto={abierto} alCambiar={setAbierto} />
        </Suspense>
      ) : null}
    </>
  )
}
