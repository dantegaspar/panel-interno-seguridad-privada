import { Link, type LinkProps } from '@tanstack/react-router'
import { Bell } from 'lucide-react'
import { AnimatePresence, motion } from 'motion/react'
import { useState } from 'react'

import { useSesion } from '@/entities/sesion/hooks/use-sesion'
import { useTranslation } from '@/lib/i18n'
import type { shell } from '@/lib/i18n/es-MX/shell'
import { cn } from '@/utils/cn'
import { Button } from '@/components/ui/button'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { badgePop } from '@/components/motion/variants'
import { IconoDatosDePrueba } from '@/components/patterns/datos-de-prueba'

import { navegacionVisible, type ClaveSeccion } from './navegacion'

type ClaveAviso = keyof typeof shell.barra.avisos.lista

interface Aviso {
  clave: ClaveAviso
  seccion: ClaveSeccion
  a: LinkProps['to']
  urgente: boolean
}

/** Avisos de prueba mientras no exista la ruta de avisos en el contrato del API. */
const AVISOS: readonly Aviso[] = [
  { clave: 'sinLatido', seccion: 'inventario', a: '/inventario', urgente: true },
  { clave: 'hueco', seccion: 'guardias', a: '/guardias', urgente: true },
  { clave: 'vencido', seccion: 'cobranza', a: '/cobranza', urgente: false },
  { clave: 'aclaracion', seccion: 'jornada', a: '/jornada', urgente: false },
  { clave: 'atencion', seccion: 'soporte', a: '/soporte', urgente: false },
]

function useAvisosVisibles() {
  const { data: sesion } = useSesion()
  const secciones = new Set(
    navegacionVisible(sesion?.personal.papeles ?? []).map((elemento) => elemento.seccion),
  )
  return AVISOS.filter((aviso) => secciones.has(aviso.seccion))
}

/**
 * La campana: lo que pide atención, cada aviso con un enlace a su sección. Cuando cambia el número de avisos, el
 * globo nuevo aparece creciendo; al cargar no se anima.
 */
export function Avisos() {
  const { t } = useTranslation('shell')
  const [abierto, setAbierto] = useState(false)
  const avisos = useAvisosVisibles()
  const etiqueta =
    avisos.length > 0 ? t('barra.avisos.abrirConCuenta', { count: avisos.length }) : t('barra.avisos.abrir')
  return (
    <Popover open={abierto} onOpenChange={setAbierto}>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="icon" className="relative hover:bg-texto/5" aria-label={etiqueta}>
          <Bell aria-hidden />
          <AnimatePresence initial={false}>
            {avisos.length > 0 ? (
              <motion.span
                key={avisos.length}
                variants={badgePop}
                initial="hidden"
                animate="visible"
                exit="hidden"
                aria-hidden
                className="absolute top-1 right-1 flex size-4 items-center justify-center rounded-full bg-danger text-[0.625rem] font-semibold text-sobre-danger"
              >
                {avisos.length}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0">
        <div className="flex items-center gap-2 border-b border-texto/10 px-4 py-3">
          <h2 className="flex-1 text-sm font-semibold">{t('barra.avisos.titulo')}</h2>
          <IconoDatosDePrueba />
        </div>
        <ListaAvisos avisos={avisos} alElegir={() => setAbierto(false)} />
        <div className="border-t border-texto/10 p-2">
          <Button asChild variant="ghost" size="sm" className="w-full">
            <Link to="/" onClick={() => setAbierto(false)}>
              {t('barra.avisos.verTodo')}
            </Link>
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  )
}

function ListaAvisos({ avisos, alElegir }: { avisos: readonly Aviso[]; alElegir: () => void }) {
  const { t } = useTranslation('shell')
  if (avisos.length === 0) {
    return <p className="px-4 py-6 text-center text-sm text-texto-suave">{t('barra.avisos.vacio')}</p>
  }
  return (
    <ul className="max-h-80 divide-y divide-borde overflow-y-auto">
      {avisos.map(({ clave, a, urgente }) => (
        <li key={clave}>
          <Link
            to={a}
            onClick={alElegir}
            className="flex gap-3 px-4 py-3 text-sm transition-colors duration-(--mov-rapido) hover:bg-texto/7 focus-visible:bg-texto/7 focus-visible:outline-none"
          >
            <span
              aria-hidden
              className={cn('mt-1.5 size-2 shrink-0 rounded-full', urgente ? 'bg-danger' : 'bg-info')}
            />
            <span className="flex flex-col gap-0.5">
              <span>{t(`barra.avisos.lista.${clave}.texto`)}</span>
              <span className="text-xs text-texto-tenue">
                {urgente ? `${t('barra.avisos.urgente')} · ` : ''}
                {t(`barra.avisos.lista.${clave}.cuando`)}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
