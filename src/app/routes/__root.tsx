import { createRootRouteWithContext, Outlet, useLocation } from '@tanstack/react-router'
import { useEffect } from 'react'

import { GlobalBusyOverlay } from '@/app/shell/global-busy-overlay'
import type { RouterContext } from '@/app/router'
import { useEsperaGlobal } from '@/stores/espera-global'

export const Route = createRootRouteWithContext<RouterContext>()({
  component: Raiz,
})

// La capa de espera va aquí y no en el shell: al cambiar de fraccionamiento o reintentar, el shell se sustituye
// por su silueta o por la pantalla de error, y la misma capa tiene que seguir encima hasta que la ruta resuelva.
function Raiz() {
  const pathname = useLocation({ select: (ubicacion) => ubicacion.pathname })

  // El error de una acción es de la pantalla donde se pidió: si la persona se va (con Atrás), no la sigue.
  useEffect(() => {
    const { fase, cancelar } = useEsperaGlobal.getState()
    if (fase === 'error') cancelar()
  }, [pathname])

  return (
    <>
      <Outlet />
      <GlobalBusyOverlay />
    </>
  )
}
