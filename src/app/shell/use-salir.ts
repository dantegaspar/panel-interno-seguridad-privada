import { useNavigate } from '@tanstack/react-router'

import { confirmarDescarteDeCambios } from '@/components/patterns/cambios-sin-guardar'
import { useCerrarSesion } from '@/entities/sesion/hooks/use-cerrar-sesion'
import { useTranslation } from '@/lib/i18n'
import { useEsperaGlobal } from '@/stores/espera-global'

/**
 * Cierra la sesión y lleva a ingresar. Si hay cambios sin guardar, pregunta primero; después, la capa de espera global
 * cubre la pantalla, atiende el error y deja pasar una sola salida a la vez. Devuelve `salir`, que recibe a dónde
 * vuelve el foco si se cancela.
 */
export function useSalir() {
  const { t } = useTranslation('shell')
  const navigate = useNavigate()
  const cerrarSesion = useCerrarSesion()
  const esperar = useEsperaGlobal((estado) => estado.ejecutar)

  return async function salir(origenFoco: HTMLElement | null) {
    // Se pregunta antes: con la sesión ya cerrada no se podría seguir editando.
    if (!(await confirmarDescarteDeCambios(origenFoco))) return
    void esperar(
      async () => {
        await cerrarSesion.mutateAsync()
        // Ya se preguntó: ninguna guardia puede dejar el panel abierto sin sesión.
        await navigate({ to: '/acceso/ingresar', ignoreBlocker: true })
      },
      { procesando: t('espera.cerrandoSesion'), fallo: t('errorAplicacion.falloAlSalir') },
      origenFoco,
    )
  }
}
