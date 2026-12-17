import { Link } from '@tanstack/react-router'
import { LogOut, Moon, PanelLeftClose, PanelLeftOpen, ShieldCheck, Sun } from 'lucide-react'
import { useRef, useSyncExternalStore } from 'react'

import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { useTranslation } from '@/lib/i18n'
import { useUiPreferences } from '@/stores/preferences'
import { cn } from '@/utils/cn'
import { Button } from '@/components/ui/button'
import { Avatar } from '@/components/ui/misc'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { IconoDatosDePrueba } from '@/components/patterns/datos-de-prueba'

import { navegacionVisible, seccionDePrueba, type ElementoNavegacion } from './navegacion'
import { useSalir } from './use-salir'

interface MenuLateralProps {
  /** Solo íconos: el nombre de cada sección aparece al pasar el cursor. */
  plegado: boolean
  /** En pantallas angostas el menú se cierra al elegir una sección. */
  alNavegar?: () => void
  className?: string
}

/** El menú de vidrio: marca, secciones según los papeles de la persona y, abajo, quién entró y el botón de salir. */
export function MenuLateral({ plegado, alNavegar, className }: MenuLateralProps) {
  const { t } = useTranslation('shell')
  const { data: sesion } = useSesion()
  const papeles = sesion?.personal.papeles ?? []

  return (
    <TooltipProvider delayDuration={200}>
      <nav
        aria-label={t('lateral.menuPrincipal')}
        className={cn(
          'vidrio contorno-luminoso relative flex flex-col overflow-hidden rounded-2xl p-3',
          className,
        )}
      >
        <div className={cn('mb-5 flex items-center gap-2.5', plegado ? 'justify-center' : 'px-1.5')}>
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

        <ul className="flex flex-1 flex-col gap-0.5 overflow-y-auto">
          {navegacionVisible(papeles).map((elemento) => (
            <li key={elemento.seccion}>
              <EnlaceSeccion elemento={elemento} plegado={plegado} alNavegar={alNavegar} />
            </li>
          ))}
        </ul>

        <PieMenu plegado={plegado} conPlegado={!alNavegar} />
      </nav>
    </TooltipProvider>
  )
}

/** Quién entró, el botón de salir, el de cambiar de tema y, en escritorio, el de plegar el menú. */
function PieMenu({ plegado, conPlegado }: { plegado: boolean; conPlegado: boolean }) {
  const { t } = useTranslation(['shell', 'comun'])
  const salir = useSalir()
  const botonSalir = useRef<HTMLButtonElement>(null)
  return (
    <div className="mt-3 flex flex-col gap-2 border-t border-texto/10 pt-3">
      <Identidad plegado={plegado} />
      <div className={cn('flex gap-1', plegado ? 'flex-col items-center' : 'items-center')}>
        <Button
          ref={botonSalir}
          variant="ghost"
          size={plegado ? 'icon' : 'sm'}
          className={cn('hover:bg-texto/5', plegado ? '' : 'flex-1 justify-start')}
          aria-label={plegado ? t('comun:acciones.salir') : undefined}
          onClick={() => void salir(botonSalir.current)}
        >
          <LogOut aria-hidden />
          {plegado ? null : t('comun:acciones.salir')}
        </Button>
        {conPlegado ? <BotonPlegar plegado={plegado} /> : null}
        <BotonTema />
      </div>
    </div>
  )
}

function Identidad({ plegado }: { plegado: boolean }) {
  const { t } = useTranslation('shell')
  const { data: sesion } = useSesion()
  const papeles = sesion?.personal.papeles ?? []
  const nombre = sesion?.personal.nombre ?? ''
  return (
    <div className={cn('flex items-center gap-2.5', plegado ? 'justify-center' : 'px-1.5')}>
      <Avatar name={nombre} />
      {plegado ? null : (
        <span className="flex min-w-0 flex-col leading-tight">
          <span className="truncate text-sm font-medium">{nombre}</span>
          <span className="truncate text-xs text-texto-suave">
            {papeles.map((papel) => t(`usuario.papeles.${papel}`)).join(', ')}
          </span>
        </span>
      )}
    </div>
  )
}

const CONSULTA_OSCURO = '(prefers-color-scheme: dark)'
const ATAJO_PLEGAR_ARIA = 'Control+B Meta+B'

function suscribirAlTemaDelSistema(alCambiar: () => void) {
  const consulta = window.matchMedia(CONSULTA_OSCURO)
  consulta.addEventListener('change', alCambiar)
  return () => consulta.removeEventListener('change', alCambiar)
}

function leerTemaDelSistema() {
  return window.matchMedia(CONSULTA_OSCURO).matches
}

/** Tema que se ve ahora mismo: el elegido o, si sigue al sistema, el que el sistema prefiere. */
function useTemaOscuro() {
  const tema = useUiPreferences((estado) => estado.theme)
  const sistemaOscuro = useSyncExternalStore(suscribirAlTemaDelSistema, leerTemaDelSistema, () => false)
  if (tema === 'system') return sistemaOscuro
  return tema === 'dark'
}

/** El atajo visible según la plataforma: en Mac la tecla de comando; en el resto, Control. */
function useAtajoVisible() {
  const { t } = useTranslation('shell')
  const esMac = typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.platform)
  return esMac ? t('lateral.atajoMac') : t('lateral.atajoOtros')
}

/** Alterna entre el tema claro y el oscuro partiendo del que se ve ahora. */
function BotonTema() {
  const { t } = useTranslation('shell')
  const setTema = useUiPreferences((estado) => estado.setTheme)
  const oscuro = useTemaOscuro()
  const etiqueta = oscuro ? t('lateral.cambiarATemaClaro') : t('lateral.cambiarATemaOscuro')
  return (
    <Button
      variant="ghost"
      size="icon"
      className="hover:bg-texto/5"
      aria-label={etiqueta}
      onClick={() => setTema(oscuro ? 'light' : 'dark')}
    >
      {oscuro ? <Sun aria-hidden /> : <Moon aria-hidden />}
    </Button>
  )
}

function BotonPlegar({ plegado }: { plegado: boolean }) {
  const { t } = useTranslation('shell')
  const alternarMenu = useUiPreferences((estado) => estado.toggleSidebar)
  const atajo = useAtajoVisible()
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="hover:bg-texto/5"
          aria-label={plegado ? t('lateral.expandir') : t('lateral.plegar')}
          aria-keyshortcuts={ATAJO_PLEGAR_ARIA}
          aria-expanded={!plegado}
          onClick={alternarMenu}
        >
          {plegado ? <PanelLeftOpen aria-hidden /> : <PanelLeftClose aria-hidden />}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="top">
        {plegado ? t('lateral.expandirConAtajo', { atajo }) : t('lateral.plegarConAtajo', { atajo })}
      </TooltipContent>
    </Tooltip>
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
