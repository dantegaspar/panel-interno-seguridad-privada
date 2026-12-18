import { ChevronDown, Keyboard, LogOut, Monitor, Moon, Sun } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useRef, useState } from 'react'

import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import type { Papel } from '@/entities/sesion/types'
import { useTranslation } from '@/lib/i18n'
import { useUiPreferences } from '@/stores/preferences'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, Kbd } from '@/components/ui/misc'
import { iconSwap } from '@/components/motion/variants'

import { useTemaOscuro, useTextoAtajo } from './atajos'
import { useSalir } from './use-salir'

const TEMAS = ['light', 'dark', 'system'] as const
type Tema = (typeof TEMAS)[number]

function esTema(valor: string): valor is Tema {
  return (TEMAS as readonly string[]).includes(valor)
}

const ICONO_TEMA = { light: Sun, dark: Moon, system: Monitor } as const

/**
 * Claro, oscuro o el del sistema: un menú con opción única (el "mode toggle" de shadcn). Al cambiar, el sol y la luna
 * se relevan girando y los dos temas se funden (ver `applyTheme`).
 */
export function MenuTema() {
  const { t } = useTranslation('shell')
  const tema = useUiPreferences((estado) => estado.theme)
  const setTema = useUiPreferences((estado) => estado.setTheme)
  const oscuro = useTemaOscuro()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="hover:bg-texto/5" aria-label={t('barra.tema.abrir')}>
          <span className="relative size-4" aria-hidden>
            <AnimatePresence initial={false}>
              <motion.span
                key={oscuro ? 'luna' : 'sol'}
                variants={iconSwap}
                initial="hidden"
                animate="visible"
                exit="exit"
                className="absolute inset-0 flex items-center justify-center"
              >
                {oscuro ? <Moon /> : <Sun />}
              </motion.span>
            </AnimatePresence>
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44">
        <DropdownMenuLabel>{t('barra.tema.titulo')}</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={tema} onValueChange={(valor) => esTema(valor) && setTema(valor)}>
          {TEMAS.map((opcion) => {
            const Icono = ICONO_TEMA[opcion]
            return (
              <DropdownMenuRadioItem key={opcion} value={opcion}>
                <Icono aria-hidden />
                {t(`barra.tema.opciones.${opcion}`)}
              </DropdownMenuRadioItem>
            )
          })}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** La cuenta (el "NavUser" de shadcn): quién entró, sus papeles, los atajos y, aparte y en rojo, cerrar sesión. */
export function MenuUsuario() {
  const { t } = useTranslation(['shell', 'comun'])
  const { data: sesion } = useSesion()
  const salir = useSalir()
  const disparador = useRef<HTMLButtonElement>(null)
  const [verAtajos, setVerAtajos] = useState(false)
  const nombre = sesion?.personal.nombre ?? ''
  return (
    <>
      <DropdownMenu modal={false}>
        <DropdownMenuTrigger asChild>
          <Button
            ref={disparador}
            variant="ghost"
            className="group h-9 gap-2 px-1.5 hover:bg-texto/5"
            aria-label={t('barra.usuario.abrir', { nombre })}
          >
            <Avatar name={nombre} className="size-7" />
            <span className="max-w-32 truncate text-sm font-medium text-texto max-xl:hidden">{nombre}</span>
            {/* La flecha gira al abrir: indica que el menú está abierto y por dónde se cierra. */}
            <ChevronDown
              className="text-texto-tenue transition-transform duration-(--mov-interaccion) ease-(--mov-curva-entrada) group-data-[state=open]:rotate-180 max-sm:hidden motion-reduce:transition-none"
              aria-hidden
            />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-64">
          <Identidad
            nombre={nombre}
            correo={sesion?.personal.correo ?? ''}
            papeles={sesion?.personal.papeles ?? []}
          />
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={() => setVerAtajos(true)}>
            <Keyboard aria-hidden />
            {t('barra.usuario.atajos')}
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive" onSelect={() => void salir(disparador.current)}>
            <LogOut aria-hidden />
            {t('comun:acciones.salir')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DialogoAtajos abierto={verAtajos} alCambiar={setVerAtajos} />
    </>
  )
}

function Identidad({
  nombre,
  correo,
  papeles,
}: {
  nombre: string
  correo: string
  papeles: readonly Papel[]
}) {
  const { t } = useTranslation('shell')
  return (
    <div className="flex items-center gap-3 px-2 py-2">
      <Avatar name={nombre} className="size-9" />
      <div className="flex min-w-0 flex-col leading-tight">
        <span className="truncate text-sm font-medium">{nombre}</span>
        <span className="truncate text-xs text-texto-suave">{correo}</span>
        <span className="truncate text-xs text-texto-tenue">
          {papeles.map((papel) => t(`usuario.papeles.${papel}`)).join(', ')}
        </span>
      </div>
    </div>
  )
}

/** Un diálogo de ejemplo: la lista de atajos del teclado. */
function DialogoAtajos({ abierto, alCambiar }: { abierto: boolean; alCambiar: (abierto: boolean) => void }) {
  const { t } = useTranslation('shell')
  const atajoBuscar = useTextoAtajo('k')
  const atajoMenu = useTextoAtajo('b')
  const filas = [
    { accion: t('barra.buscador.abrir'), atajo: atajoBuscar },
    { accion: t('barra.plegarOExpandir'), atajo: atajoMenu },
  ]
  return (
    <Dialog open={abierto} onOpenChange={alCambiar}>
      <DialogContent className="max-w-sm" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{t('barra.usuario.atajos')}</DialogTitle>
        </DialogHeader>
        <dl className="divide-y divide-borde">
          {filas.map(({ accion, atajo }) => (
            <div key={accion} className="flex items-center justify-between gap-4 py-2.5 text-sm">
              <dt>{accion}</dt>
              <dd>
                <Kbd>{atajo}</Kbd>
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  )
}
