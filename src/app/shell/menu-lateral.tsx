import { Link } from '@tanstack/react-router'
import { PanelLeftClose, PanelLeftOpen, ShieldCheck } from 'lucide-react'
import { motion } from 'motion/react'
import { type RefObject, useId, useRef } from 'react'

import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { useTranslation } from '@/lib/i18n'
import { useUiPreferences } from '@/stores/preferences'
import { cn } from '@/utils/cn'
import { Kbd } from '@/components/ui/misc'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { IndicadorActivo } from '@/components/motion/indicador-activo'
import { IconoDatosDePrueba } from '@/components/patterns/datos-de-prueba'

import { ariaAtajo, useTextoAtajo } from './atajos'
import { useVidrioLiquido } from './vidrio-liquido'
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
 * El canto del menú: el radio de `rounded-2xl` (20 px en este tema) y una losa gruesa, con un bisel que dobla lo de
 * atrás en los primeros 30 px y lo corre hasta unos 40 px hacia adentro.
 */
const VIDRIO_MENU = { radio: 20, bisel: 30, grosor: 70 }

/**
 * El menú de vidrio: la marca, las secciones según los papeles de la persona y, abajo, el botón de plegar. El tema,
 * la cuenta y la salida viven en la barra superior, así el único botón suelto del menú es el de plegar. Al cambiar de
 * sección, la marca de la sección activa se desliza desde la anterior.
 */
export function MenuLateral({ plegado, alNavegar, plegable = false, className }: MenuLateralProps) {
  const { t } = useTranslation('shell')
  const { data: sesion } = useSesion()
  const papeles = sesion?.personal.papeles ?? []
  // Cada menú (el fijo y el del teléfono) mueve su propia marca: no se pasa de uno a otro.
  const grupo = `${useId()}-seccion`
  const panel = useRef<HTMLElement>(null)
  const { filtro: filtroVidrio, atributos: vidrio } = useVidrioLiquido(panel, VIDRIO_MENU)
  // La burbuja con destello acompaña el cambio de sección que la persona hace en este menú, no la primera vez que
  // se pinta (al cargar la página o al abrir el del teléfono).
  const elegidoRef = useRef(false)

  return (
    <TooltipProvider delayDuration={200}>
      {/* `layoutRoot`: el menú queda fijo a la ventana, así la marca se mide contra él y no contra la página. */}
      <motion.nav
        ref={panel}
        {...vidrio}
        layoutRoot
        aria-label={t('lateral.menuPrincipal')}
        className={cn('vidrio contorno-luminoso relative flex flex-col rounded-2xl p-3', className)}
      >
        {filtroVidrio}
        <span aria-hidden className="contorno-halo" />
        <div className={cn('relative mb-5 flex items-center gap-2.5', plegado ? 'justify-center' : 'px-1.5')}>
          <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-marca text-sobre-marca shadow-media">
            <ShieldCheck className="size-5" aria-hidden />
          </span>
          {plegado ? null : (
            <span className="flex min-w-0 animate-capa-entra flex-col leading-tight">
              <span className="truncate text-sm font-semibold">{t('producto')}</span>
              <span className="truncate text-xs text-texto-suave">{t('empresa')}</span>
            </span>
          )}
        </div>

        <motion.ul
          layoutScroll
          // El margen negativo con su relleno deja 4 px alrededor: la burbuja de la marca crece un poco al cambiar de
          // sección y la lista, que recorta lo que se sale, no debe cortarla.
          className="relative -m-1 flex flex-1 flex-col gap-0.5 overflow-x-hidden overflow-y-auto p-1"
        >
          {navegacionVisible(papeles).map((elemento) => (
            <li key={elemento.seccion}>
              <EnlaceSeccion
                elemento={elemento}
                plegado={plegado}
                grupo={grupo}
                elegidoRef={elegidoRef}
                alNavegar={alNavegar}
              />
            </li>
          ))}
        </motion.ul>
        {plegable ? <BotonPlegar plegado={plegado} /> : null}
      </motion.nav>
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
        <span className="flex flex-1 animate-capa-entra items-center gap-2.5">
          <span className="flex-1 truncate text-left">{etiqueta}</span>
          <Kbd>{atajo}</Kbd>
        </span>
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
  grupo,
  elegidoRef,
  alNavegar,
}: {
  elemento: ElementoNavegacion
  plegado: boolean
  /** El nombre de la marca de sección activa de este menú. */
  grupo: string
  /** Si la persona ya eligió una sección en este menú: entonces la marca que aparece lleva destello. */
  elegidoRef: RefObject<boolean>
  alNavegar?: () => void
}) {
  const { t } = useTranslation('navegacion')
  const { seccion, a, icono: Icono } = elemento
  const nombre = t(`secciones.${seccion}`)
  const enlace = (
    <Link
      to={a}
      onClick={() => {
        elegidoRef.current = true
        alNavegar?.()
      }}
      activeOptions={{ exact: a === '/' }}
      aria-label={plegado ? nombre : undefined}
      className={cn(
        'relative flex h-9 items-center rounded-xl text-sm text-texto-suave transition-colors duration-(--mov-rapido)',
        'hover:bg-texto/5 hover:text-texto',
        'data-[status=active]:font-medium data-[status=active]:text-marca-texto',
        plegado ? 'justify-center' : 'px-2.5',
      )}
    >
      {({ isActive }) => (
        <>
          {isActive ? (
            <IndicadorActivo
              grupo={grupo}
              radio={12}
              destello={elegidoRef.current}
              className="bg-superficie/80 shadow-sutil dark:bg-white/10"
            />
          ) : null}
          <span className={cn('relative flex min-w-0 items-center gap-2.5', !plegado && 'flex-1')}>
            <Icono className="size-4.5 shrink-0" aria-hidden />
            {plegado ? null : (
              <>
                <span className="flex-1 animate-capa-entra truncate">{nombre}</span>
                {seccionDePrueba(seccion) ? <IconoDatosDePrueba /> : null}
              </>
            )}
          </span>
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
