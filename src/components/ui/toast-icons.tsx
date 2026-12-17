import { CheckCircle2, Info, Loader2, OctagonAlert, TriangleAlert } from 'lucide-react'
import { motion } from 'motion/react'

import { errorIconMotion, successIconMotion } from '../motion/variants'

/**
 * Íconos animados de los avisos (sonner). El movimiento indica el resultado antes de leer:
 * la palomita salta (éxito), el octágono se sacude (error), la sirena oscila (crítico).
 * Motion respeta `MotionConfig reducedMotion="user"`: con movimiento reducido solo aparecen.
 */
function SuccessToastIcon() {
  return (
    <motion.span
      variants={successIconMotion}
      initial="enter"
      animate="visible"
      className="inline-flex"
      aria-hidden
    >
      <CheckCircle2 className="size-5" />
    </motion.span>
  )
}

function ErrorToastIcon() {
  return (
    <motion.span
      variants={errorIconMotion}
      initial="enter"
      animate="visible"
      className="inline-flex"
      aria-hidden
    >
      <OctagonAlert className="size-5" />
    </motion.span>
  )
}

function WarningToastIcon() {
  return (
    <motion.span
      variants={errorIconMotion}
      initial="enter"
      animate="visible"
      className="inline-flex"
      aria-hidden
    >
      <TriangleAlert className="size-5" />
    </motion.span>
  )
}

function InfoToastIcon() {
  return (
    <motion.span
      variants={successIconMotion}
      initial="enter"
      animate="visible"
      className="inline-flex"
      aria-hidden
    >
      <Info className="size-5" />
    </motion.span>
  )
}

/** Íconos para `<Toaster icons>`: cada tipo de aviso lleva su gesto. */
export const toastIcons = {
  success: <SuccessToastIcon />,
  error: <ErrorToastIcon />,
  warning: <WarningToastIcon />,
  info: <InfoToastIcon />,
  loading: <Loader2 className="size-5 animate-spin" aria-hidden />,
}
