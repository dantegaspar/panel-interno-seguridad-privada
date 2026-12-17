import { Link } from '@tanstack/react-router'
import { PanelLeftClose, PanelLeftOpen, ShieldCheck } from 'lucide-react'

import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { useTranslation } from '@/lib/i18n'
import { useUiPreferences } from '@/stores/preferences'
import { cn } from '@/utils/cn'
import { Kbd } from '@/components/ui/misc'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { IconoDatosDePrueba } from '@/components/patterns/datos-de-prueba'

import { ariaAtajo, useTextoAtajo } from './atajos'
import { navegacionVisible, seccionDePrueba, type ElementoNavegacion } from './navegacion'

interface MenuLateralProps {
  /** Solo íconos: el nombre de cada sección aparece al pasar el cursor. */
  plegado: boolean
  /** En pantallas angostas el menú se cierra al elegir una sección. */
  alNavegar?: () => void
  /** Muestra abajo el botón de plegar (solo en escritorio: en el teléfono el menú se cierra tocando afuera). */
  plegable?: boolean
  className?: string
}

/**
 * El menú de vidrio: la marca, las secciones según los papeles de la persona y, abajo, el botón de plegar. El tema,
 * la cuenta y la salida viven en la barra superior, así el único botón suelto del menú es el de plegar.
 */
export function MenuLateral({ plegado, alNavegar, plegable = false, className }: MenuLateralProps) {
  const { t } = useTranslation('shell')
  const { data: sesion } = useSesion()
  const papeles = sesion?.personal.papeles ?? []

  return (
    <TooltipProvider delayDuration={200}>
      <nav
        aria-label={t('lateral.menuPrincipal')}
        className={cn('vidrio contorno-luminoso relative flex flex-col rounded-2xl p-3', className)}
      >
        {/* El halo difuso que sigue a la luz del contorno: un elemento aparte para poder desenfocar el anillo. */}
        <span aria-hidden className="contorno-halo" />
        <div className={cn('relative mb-5 flex items-center gap-2.5', plegado ? 'justify-center' : 'px-1.5')}>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-marca text-sobre-marca shadow-media">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          {plegado ? null : (
            <span className="flex min-w-0 flex-col leading-tight">
              <span className="truncate text-sm font-semibold">{t('producto')}</span>
              <span className="truncate text-xs text-texto-suave">{t('empresa')}</span>
            </span>
          )}
        </div>

        <ul className="relative flex flex-1 flex-col gap-0.5 overflow-x-hidden overflow-y-auto">
          {navegacionVisible(papeles).map((elemento) => (
            <li key={elemento.seccion}>
              <EnlaceSeccion elemento={elemento} plegado={plegado} alNavegar={alNavegar} />
            </li>
          ))}
        </ul>
        {plegable ? <BotonPlegar plegado={plegado} /> : null}
      </nav>
    </TooltipProvider>
  )
}

/**
 * Plegar o expandir, al pie del menú y separado por una línea. Expandido lleva texto y atajo; plegado, la flecha del
 * ícono apunta hacia donde se abrirá.
 */
function BotonPlegar({ plegado }: { plegado: boolean }) {
  const { t } = useTranslation('shell')
  const alternar = useUiPreferences((estado) => estado.toggleSidebar)
  const atajo = useTextoAtajo('b')
  const etiqueta = plegado ? t('lateral.expandir') : t('lateral.plegar')
  const Icono = plegado ? PanelLeftOpen : PanelLeftClose
  const boton = (
    <button
      type="button"
      onClick={alternar}
      aria-label={plegado ? etiqueta : undefined}
      aria-expanded={!plegado}
      aria-keyshortcuts={ariaAtajo('b')}
      className={cn(
        'flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-xl text-sm text-texto-suave transition-colors duration-(--mov-rapido) hover:bg-texto/5 hover:text-texto',
        plegado ? 'justify-center' : 'px-2.5',
      )}
    >
      <Icono className="size-4.5 shrink-0" aria-hidden />
      {plegado ? null : (
        <>
          <span className="flex-1 truncate text-left">{etiqueta}</span>
          <Kbd>{atajo}</Kbd>
        </>
      )}
    </button>
  )
  return (
    <div className="relative mt-3 border-t border-texto/10 pt-3">
      {plegado ? (
        <Tooltip>
          <TooltipTrigger asChild>{boton}</TooltipTrigger>
          <TooltipContent side="right">{t('barra.conAtajo', { accion: etiqueta, atajo })}</TooltipContent>
        </Tooltip>
      ) : (
        boton
      )}
    </div>
  )
}

function EnlaceSeccion({
  elemento,
  plegado,
  alNavegar,
}: {
  elemento: ElementoNavegacion
  plegado: boolean
  alNavegar?: () => void
}) {
  const { t } = useTranslation('navegacion')
  const { seccion, a, icono: Icono } = elemento
  const nombre = t(`secciones.${seccion}`)
  const enlace = (
    <Link
      to={a}
      onClick={alNavegar}
      activeOptions={{ exact: a === '/' }}
      aria-label={plegado ? nombre : undefined}
      className={cn(
        'flex h-9 items-center gap-2.5 rounded-xl text-sm text-texto-suave transition-colors duration-(--mov-rapido)',
        'hover:bg-texto/5 hover:text-texto',
        'data-[status=active]:bg-superficie/80 data-[status=active]:font-medium data-[status=active]:text-marca-texto data-[status=active]:shadow-sutil dark:data-[status=active]:bg-white/10',
        plegado ? 'justify-center' : 'px-2.5',
      )}
    >
      <Icono className="size-4.5 shrink-0" aria-hidden />
      {plegado ? null : (
        <>
          <span className="flex-1 truncate">{nombre}</span>
          {seccionDePrueba(seccion) ? <IconoDatosDePrueba /> : null}
        </>
      )}
    </Link>
  )
  if (!plegado) return enlace
  return (
    <Tooltip>
      <TooltipTrigger asChild>{enlace}</TooltipTrigger>
      <TooltipContent side="right">{nombre}</TooltipContent>
    </Tooltip>
  )
}
