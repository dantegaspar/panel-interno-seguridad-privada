import { motion } from 'motion/react'

import { cn } from '@/utils/cn'

import { SPRING } from './variants'

interface IndicadorActivoProps {
  /** El mismo nombre en todas las opciones de un grupo: al cambiar de opción, la marca va de una a otra. */
  grupo: string
  /** Radio de las esquinas en px. Motion lo corrige mientras la marca cambia de ancho para que no se deforme. */
  radio: number
  className?: string
}

/**
 * La marca de la opción activa (menú lateral, pestañas). Solo la dibuja la opción activa; al elegir otra, la marca
 * se desliza desde la anterior con un resorte sin rebote en lugar de apagarse en una y encenderse en otra: se ve de
 * dónde viene la persona y a dónde fue. Va detrás del contenido de la opción, que debe ir en un elemento `relative`.
 */
export function IndicadorActivo({ grupo, radio, className }: IndicadorActivoProps) {
  return (
    <motion.span
      aria-hidden
      layoutId={grupo}
      transition={SPRING.indicator}
      style={{ borderRadius: radio }}
      className={cn('pointer-events-none absolute inset-0', className)}
    />
  )
}
