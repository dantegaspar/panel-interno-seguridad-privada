import { useEffect, useRef, useState } from 'react'

import { useTranslation } from '@/lib/i18n'
import { useEsperaGlobal } from '@/stores/espera-global'
import { Alert } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { LoadingSpinner } from '@/components/ui/loading-spinner'

/**
 * Capa de espera de las acciones que afectan a todo el panel: cubre el menú, la barra y el contenido con el
 * fondo de los diálogos, bloquea clic y teclado y dice qué se está haciendo. Si la acción falla, muestra qué
 * pasó con Reintentar y Cancelar. Se monta una sola vez, en la ruta raíz; el estado vive en `useEsperaGlobal`.
 */
export function GlobalBusyOverlay() {
  const { t } = useTranslation(['shell', 'comun'])
  const fase = useEsperaGlobal((estado) => estado.fase)
  const textos = useEsperaGlobal((estado) => estado.textos)
  const reintentar = useEsperaGlobal((estado) => estado.reintentar)
  const cancelar = useEsperaGlobal((estado) => estado.cancelar)

  // El menú desde el que se pidió la acción ya se cerró: el foco vuelve a su botón, no a la página.
  function devolverFoco(evento: Event) {
    const origen = useEsperaGlobal.getState().origenFoco
    if (!origen?.isConnected) return
    evento.preventDefault()
    origen.focus()
  }
  const botonReintentar = useRef<HTMLButtonElement>(null)

  // Al retirarse, la capa se desvanece con lo último que mostró: sin esto, tras Cancelar se vería un instante
  // el indicador de espera en vez del error.
  const [contenido, fijarContenido] = useState<'procesando' | 'error'>('procesando')
  if (fase !== 'inactiva' && fase !== contenido) fijarContenido(fase)
  const conError = contenido === 'error'

  // Si la capa se desmonta abierta, no queda un error pendiente que bloquee la siguiente acción global.
  useEffect(() => () => useEsperaGlobal.getState().cancelar(), [])

  // Al fallar, el foco pasa a Reintentar: quien usa el teclado o un lector llega a la acción sin buscarla.
  useEffect(() => {
    if (conError) botonReintentar.current?.focus()
  }, [conError])

  return (
    // Sin `onOpenChange`: Escape y los clics fuera no pueden retirarla; solo termina la acción o se cancela.
    <Dialog open={fase !== 'inactiva'}>
      <DialogContent
        hideClose
        className="max-w-sm"
        aria-describedby={undefined}
        onCloseAutoFocus={devolverFoco}
      >
        <div role="status" aria-live="polite" className="flex items-center gap-3">
          {conError ? null : <LoadingSpinner className="size-5" />}
          <DialogTitle>{conError ? t('espera.noSeCompleto') : textos?.procesando}</DialogTitle>
        </div>
        {conError ? (
          <>
            <Alert tone="danger">{textos?.fallo}</Alert>
            <DialogFooter>
              <Button variant="secondary" onClick={cancelar}>
                {t('comun:acciones.cancelar')}
              </Button>
              <Button ref={botonReintentar} onClick={() => void reintentar()}>
                {t('comun:acciones.reintentar')}
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
