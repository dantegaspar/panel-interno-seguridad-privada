import { useBlocker } from '@tanstack/react-router'
import { useCallback, useEffect, useRef, useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'

/** Abre la pregunta de una guardia montada. Devuelve `null`, sin preguntar, si esa guardia no tiene cambios. */
type Preguntar = (origenFoco: HTMLElement | null) => Promise<boolean> | null

const guardiasMontadas = new Set<Preguntar>()

/**
 * Pregunta por los cambios sin guardar antes de una acción que no puede esperar a que la detenga la navegación
 * (cerrar la sesión), con el diálogo de la guardia que los tiene. Resuelve `true` si no hay cambios o si la persona
 * elige descartarlos. Si sigue editando, el foco vuelve a `origenFoco`.
 */
export function confirmarDescarteDeCambios(origenFoco: HTMLElement | null): Promise<boolean> {
  for (const preguntar of guardiasMontadas) {
    const respuesta = preguntar(origenFoco)
    if (respuesta) return respuesta
  }
  return Promise.resolve(true)
}

/** La pregunta que una guardia hace por `confirmarDescarteDeCambios`; la de una navegación la lleva su bloqueo. */
function usePreguntaPorCambios(hayCambios: () => boolean) {
  const [preguntando, fijarPreguntando] = useState(false)
  const responder = useRef<((descartar: boolean) => void) | null>(null)
  const origenFoco = useRef<HTMLElement | null>(null)

  const cerrarPregunta = useCallback((descartar: boolean) => {
    // Al descartar, el foco es de lo que sigue (la capa de espera).
    if (descartar) origenFoco.current = null
    responder.current?.(descartar)
    responder.current = null
    fijarPreguntando(false)
  }, [])

  useEffect(() => {
    const preguntar: Preguntar = (origen) => {
      if (!hayCambios()) return null
      // Con la pregunta ya abierta, otra petición no sigue: solo cuenta la respuesta a la primera.
      if (responder.current) return Promise.resolve(false)
      origenFoco.current = origen
      fijarPreguntando(true)
      return new Promise((resolver) => {
        responder.current = resolver
      })
    }
    guardiasMontadas.add(preguntar)
    return () => {
      guardiasMontadas.delete(preguntar)
      cerrarPregunta(false)
    }
  }, [hayCambios, cerrarPregunta])

  function devolverFoco(evento: Event) {
    const origen = origenFoco.current
    origenFoco.current = null
    if (!origen?.isConnected) return
    evento.preventDefault()
    origen.focus()
  }

  return { preguntando, cerrarPregunta, devolverFoco }
}

interface GuardiaCambiosSinGuardarProps {
  /**
   * Hay cambios que se perderían al salir. Puede ser una función: se evalúa en el momento de navegar,
   * así una pantalla que guarda y navega enseguida no queda bloqueada por un estado obsoleto.
   */
  activo: boolean | (() => boolean)
}

/**
 * Avisa antes de abandonar un formulario con cambios sin guardar: tanto al navegar dentro del panel
 * (diálogo propio) como al cerrar o recargar la pestaña (aviso del navegador). El mismo diálogo responde a
 * `confirmarDescarteDeCambios`.
 */
export function GuardiaCambiosSinGuardar({ activo }: GuardiaCambiosSinGuardarProps) {
  const { t } = useTranslation('patrones')
  const ultimo = useRef(activo)
  useEffect(() => {
    ultimo.current = activo
  })
  const hayCambios = useCallback(
    () => (typeof ultimo.current === 'function' ? ultimo.current() : ultimo.current),
    [],
  )

  const { preguntando, cerrarPregunta, devolverFoco } = usePreguntaPorCambios(hayCambios)

  const bloqueo = useBlocker({
    shouldBlockFn: () => {
      // Una navegación (Atrás) con la pregunta abierta la sustituye: el diálogo pasa a preguntar por ella.
      cerrarPregunta(false)
      return hayCambios()
    },
    enableBeforeUnload: hayCambios,
    withResolver: true,
  })

  function seguirEditando() {
    cerrarPregunta(false)
    bloqueo.reset?.()
  }

  function descartar() {
    cerrarPregunta(true)
    bloqueo.proceed?.()
  }

  return (
    <AlertDialog
      open={preguntando || bloqueo.status === 'blocked'}
      onOpenChange={(abierto) => !abierto && seguirEditando()}
    >
      <AlertDialogContent onCloseAutoFocus={devolverFoco}>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('cambiosSinGuardar.titulo')}</AlertDialogTitle>
          <AlertDialogDescription>{t('cambiosSinGuardar.descripcion')}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          {/* La acción segura (seguir editando) recibe el foco inicial; descartar exige elegirlo. */}
          <AlertDialogCancel onClick={seguirEditando}>{t('cambiosSinGuardar.seguir')}</AlertDialogCancel>
          <AlertDialogAction onClick={descartar}>{t('cambiosSinGuardar.descartar')}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
