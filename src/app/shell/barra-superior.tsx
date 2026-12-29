import { Link } from '@tanstack/react-router'
import { Menu, Search } from 'lucide-react'
import { lazy, Suspense, useCallback, useMemo, useRef, useState } from 'react'

import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { useTranslation } from '@/lib/i18n'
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
import { Kbd } from '@/components/ui/misc'
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  NavigationMenuViewport,
} from '@/components/ui/navigation-menu'
import { TooltipProvider } from '@/components/ui/tooltip'

import { accesosVisibles } from './accesos'
import { ariaAtajo, useAtajo, useTextoAtajo } from './atajos'
import { Avisos } from './avisos'
import { MenuTema, MenuUsuario } from './menus-barra'
import type { ClaveSeccion } from './navegacion'
import { useVidrioLiquido } from './vidrio-liquido'

// El buscador (cmdk) se descarga la primera vez que se abre: no pesa en la carga inicial del sistema.
const Buscador = lazy(() => import('./buscador').then((modulo) => ({ default: modulo.Buscador })))

interface BarraSuperiorProps {
  seccionActual: ClaveSeccion | undefined
  abiertoEnMovil: boolean
  alAbrirMenuMovil: () => void
  className?: string
}

/**
 * El canto de la parte de vidrio de la barra: el radio de `rounded-2xl` y la misma losa gruesa del menú, en la
 * proporción que cabe. El bisel no pasa de la mitad del alto de la barra (56 px): los de arriba y abajo se encimarían
 * y quedaría un corte a media altura.
 */
const VIDRIO_BARRA = { radio: 20, bisel: 24, grosor: 52 }

/**
 * El canto del desplegable de accesos rápidos: el mismo radio y la losa de la barra. Es un menú que flota sobre el
 * contenido, así que su vidrio es el más denso (`vidrio-sobre-contenido` en styles.css).
 */
const VIDRIO_ACCESOS = { radio: 20, bisel: 24, grosor: 52 }

/**
 * La barra sobre el contenido (el "header" de los bloques de shadcn junto a `SidebarInset`): a la izquierda se funde
 * con el fondo y lleva dónde está la persona y los accesos rápidos; hacia la derecha se vuelve vidrio con buscar,
 * avisos, tema y la cuenta con la salida. Plegar el menú vive en el propio menú lateral.
 */
export function BarraSuperior({
  seccionActual,
  abiertoEnMovil,
  alAbrirMenuMovil,
  className,
}: BarraSuperiorProps) {
  const { t } = useTranslation('shell')
  const barra = useRef<HTMLElement>(null)
  const { filtro: filtroVidrio, atributos: vidrio } = useVidrioLiquido(barra, VIDRIO_BARRA)
  return (
    <TooltipProvider delayDuration={200}>
      <header
        ref={barra}
        {...vidrio}
        aria-label={t('barra.etiqueta')}
        className={cn('barra-fundida flex h-14 items-center gap-1 rounded-2xl pr-2 pl-2 md:pl-5', className)}
      >
        {/* El brillo del canto y la sombra de la parte de vidrio. */}
        <span aria-hidden className="barra-canto" />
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
        {filtroVidrio}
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
  const grupos = accesosVisibles(sesion?.papeles ?? [])
  if (grupos.length === 0) return null
  return (
    <NavigationMenu viewport={false} aria-label={t('barra.accesosRapidos')} className="ml-3 max-lg:hidden">
      <NavigationMenuList>
        <NavigationMenuItem>
          <NavigationMenuTrigger className="bg-transparent">
            {t('barra.accesosRapidos')}
          </NavigationMenuTrigger>
          <NavigationMenuContent>
            <div className={cn('grid w-max gap-x-2 gap-y-3 p-1', grupos.length > 1 && 'grid-cols-2')}>
              {grupos.map(([grupo, accesos]) => (
                <section key={grupo} aria-labelledby={`acceso-${grupo}`} className="w-52">
                  <h2 id={`acceso-${grupo}`} className="px-2.5 pb-1 text-xs font-medium text-texto-tenue">
                    {t(`barra.grupos.${grupo}`)}
                  </h2>
                  <ul>
                    {accesos.map(({ clave, a, icono: Icono }) => (
                      <li key={clave}>
                        <NavigationMenuLink asChild>
                          <Link to={a} className="flex-row items-center gap-2.5">
                            <Icono className="size-4 shrink-0 text-texto-suave" aria-hidden />
                            {t(`barra.accesos.${clave}`)}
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
      <VistaAccesos />
    </NavigationMenu>
  )
}

/**
 * Donde se abre el desplegable: vidrio, porque siempre flota sobre otros componentes. La vista solo existe mientras
 * el menú está abierto, así que la refracción se engancha al elemento cuando aparece y se suelta cuando se va.
 */
function VistaAccesos() {
  const [vista, setVista] = useState<HTMLDivElement | null>(null)
  const referencia = useMemo(() => ({ current: vista }), [vista])
  const { filtro, atributos } = useVidrioLiquido(referencia, VIDRIO_ACCESOS)
  // El filtro va aparte: Radix pone sus propios hijos en la vista.
  return (
    <>
      {filtro}
      <NavigationMenuViewport ref={setVista} material="vidrio" {...atributos} />
    </>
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
