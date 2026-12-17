import type { Transition, Variants } from 'motion/react'

/**
 * Variantes de animación con nombre por intención (sección 2.8 del plan y Principio VIII).
 * Regla: el movimiento comunica, no decora. Solo `transform` y `opacity`.
 */

/**
 * Duraciones en segundos para Motion. Reflejan las variables `--mov-*` de `app/styles.css`,
 * que son las que usan las capas de Radix y las transiciones de CSS.
 */
export const MOTION_DURATION = {
  /** Presión, color y foco. */
  fast: 0.12,
  /** Menús, errores en línea. */
  interaction: 0.16,
  /** Diálogos, paneles y detalle que se expande. */
  enter: 0.2,
  /** Salida: siempre un poco más corta que la entrada. */
  exit: 0.14,
} as const

/** Curvas de `--mov-curva-entrada` y `--mov-curva-salida` en `app/styles.css`, para que Motion y CSS se muevan igual. */
export const MOTION_EASE: Record<'enter' | 'exit', [number, number, number, number]> = {
  enter: [0.2, 0, 0, 1],
  exit: [0.4, 0, 1, 1],
}

const shortTransition: Transition = { duration: 0.2, ease: 'easeOut' }

export const criticalAlertEnter: Variants = {
  hidden: { opacity: 0, y: -24 },
  visible: { opacity: 1, y: 0, transition: shortTransition },
  exit: { opacity: 0, y: -12, transition: { duration: 0.15 } },
}

export const toastEnter: Variants = {
  hidden: { opacity: 0, x: 24 },
  visible: { opacity: 1, x: 0, transition: shortTransition },
  exit: { opacity: 0, x: 24, transition: { duration: 0.15 } },
}

/** Única animación en bucle del panel: se detiene al marcar la alerta como atendida. */
export const unattendedPulse: Variants = {
  pulsing: {
    boxShadow: ['0 0 0 0 rgb(185 28 28 / 0.55)', '0 0 0 10px rgb(185 28 28 / 0)'],
    transition: { duration: 1.5, repeat: Infinity, ease: 'easeOut' },
  },
  idle: { boxShadow: '0 0 0 0 rgb(185 28 28 / 0)' },
}

export const counterBounce: Variants = {
  initial: { scale: 1 },
  changed: { scale: [1, 1.12, 1], transition: { duration: 0.24 } },
}

/** Transición estándar de las micro-interacciones: corta y con la curva de entrada del sistema. */
export const interactionTransition: Transition = {
  duration: MOTION_DURATION.interaction,
  ease: MOTION_EASE.enter,
}

/** Un valor que cambia: el anterior sube y se desvanece, el nuevo entra desde abajo. */
export const valueChange: Variants = {
  enter: { y: '0.6em', opacity: 0 },
  visible: { y: 0, opacity: 1, transition: interactionTransition },
  exit: { y: '-0.6em', opacity: 0, transition: { duration: MOTION_DURATION.exit, ease: MOTION_EASE.exit } },
}

/** Elemento de una lista: entra desde arriba; al salir se desliza a la derecha y los demás cierran el hueco. */
export const listItemMotion: Variants = {
  enter: { opacity: 0, y: -8 },
  visible: { opacity: 1, y: 0, transition: interactionTransition },
  exit: { opacity: 0, x: 16, transition: { duration: MOTION_DURATION.exit, ease: MOTION_EASE.exit } },
}

/**
 * Vibración de emergencia: el banner crítico se sacude al llegar una alerta nueva (0.7 s) y luego
 * se queda con el pulso. Es la señal más fuerte del panel y se reserva para el nivel crítico.
 */
export const criticalShake: Variants = {
  idle: { x: 0, rotate: 0 },
  shake: {
    x: [0, -8, 8, -7, 7, -5, 5, -3, 3, 0],
    rotate: [0, -0.5, 0.5, -0.4, 0.4, -0.25, 0.25, 0, 0, 0],
    transition: { duration: 0.7, ease: 'easeInOut' },
  },
}

/** La sirena oscila mientras la alerta crítica siga sin atender (bucle permitido por la constitución). */
export const sirenSwing: Variants = {
  idle: { rotate: 0 },
  ringing: {
    rotate: [0, -16, 14, -12, 10, -6, 4, 0],
    transition: { duration: 1.1, ease: 'easeInOut', repeat: Infinity, repeatDelay: 1.3 },
  },
}

/** Ícono de éxito en un aviso: aparece creciendo con un leve sobrepaso (“listo”). */
export const successIconMotion: Variants = {
  enter: { scale: 0.4, opacity: 0, rotate: -20 },
  visible: { scale: [0.4, 1.15, 1], opacity: 1, rotate: 0, transition: { duration: 0.32, ease: 'easeOut' } },
}

/** Ícono de error en un aviso: entra y se sacude una vez (“algo falló”). */
export const errorIconMotion: Variants = {
  enter: { scale: 0.6, opacity: 0 },
  visible: {
    scale: 1,
    opacity: 1,
    x: [0, -3, 3, -2, 2, 0],
    transition: { duration: 0.36, ease: 'easeOut' },
  },
}

export const rowFlash: Variants = {
  initial: { backgroundColor: 'rgb(254 243 199 / 0.9)' },
  done: { backgroundColor: 'rgb(254 243 199 / 0)', transition: { duration: 2, ease: 'easeOut' } },
}
