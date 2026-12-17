import { Link } from '@tanstack/react-router'
import { ShieldCheck } from 'lucide-react'

import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { useTranslation } from '@/lib/i18n'
import { cn } from '@/utils/cn'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { IconoDatosDePrueba } from '@/components/patterns/datos-de-prueba'

import { navegacionVisible, seccionDePrueba, type ElementoNavegacion } from './navegacion'

interface MenuLateralProps {
  /** Solo íconos: el nombre de cada sección aparece al pasar el cursor. */
  plegado: boolean
  /** En pantallas angostas el menú se cierra al elegir una sección. */
  alNavegar?: () => void
  className?: string
}

/**
 * El menú de vidrio: la marca y las secciones según los papeles de la persona. Plegar, el tema, la cuenta y la salida
 * viven en la barra superior, para que ningún ícono suelto del menú se confunda con "cerrar sesión".
 */
export function MenuLateral({ plegado, alNavegar, className }: MenuLateralProps) {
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
      </nav>
    </TooltipProvider>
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
