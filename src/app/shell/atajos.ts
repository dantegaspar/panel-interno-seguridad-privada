import { useEffect, useSyncExternalStore } from 'react'

import { useTranslation } from '@/lib/i18n'
import { useUiPreferences } from '@/stores/preferences'

const CAMPOS_DE_TEXTO = 'input, textarea, select'

function esCampoDeTexto(objetivo: EventTarget | null) {
  if (!(objetivo instanceof HTMLElement)) return false
  return objetivo.isContentEditable || objetivo.closest(CAMPOS_DE_TEXTO) !== null
}

interface OpcionesAtajo {
  /** Si el atajo también vale mientras se escribe en un campo (el buscador sí; plegar el menú no). */
  enCampos?: boolean
}

/** Ctrl+<tecla> (⌘+<tecla> en Mac) en toda la pantalla, sin Alt ni Mayúsculas. */
export function useAtajo(tecla: string, accion: () => void, { enCampos = false }: OpcionesAtajo = {}) {
  useEffect(() => {
    function alPresionarTecla(evento: KeyboardEvent) {
      const esAtajo =
        (evento.ctrlKey || evento.metaKey) &&
        !evento.altKey &&
        !evento.shiftKey &&
        evento.key.toLowerCase() === tecla
      if (!esAtajo || evento.defaultPrevented) return
      if (!enCampos && esCampoDeTexto(evento.target)) return
      evento.preventDefault()
      accion()
    }
    window.addEventListener('keydown', alPresionarTecla)
    return () => window.removeEventListener('keydown', alPresionarTecla)
  }, [tecla, accion, enCampos])
}

const ES_MAC = typeof navigator !== 'undefined' && /mac|iphone|ipad|ipod/i.test(navigator.platform)

/** Atributo `aria-keyshortcuts` de un atajo de Ctrl/⌘ + tecla. */
export function ariaAtajo(tecla: string) {
  const mayuscula = tecla.toUpperCase()
  return `Control+${mayuscula} Meta+${mayuscula}`
}

/** El atajo como se escribe en esta plataforma: ⌘B en Mac, Ctrl+B en el resto. */
export function useTextoAtajo(tecla: string) {
  const { t } = useTranslation('shell')
  return t(ES_MAC ? 'atajos.mac' : 'atajos.otros', { tecla: tecla.toUpperCase() })
}

const CONSULTA_OSCURO = '(prefers-color-scheme: dark)'

function suscribirAlTemaDelSistema(alCambiar: () => void) {
  const consulta = window.matchMedia(CONSULTA_OSCURO)
  consulta.addEventListener('change', alCambiar)
  return () => consulta.removeEventListener('change', alCambiar)
}

function leerTemaDelSistema() {
  return window.matchMedia(CONSULTA_OSCURO).matches
}

/** El tema que se ve ahora: el elegido o, si sigue al sistema, el que el sistema prefiere. */
export function useTemaOscuro() {
  const tema = useUiPreferences((estado) => estado.theme)
  const sistemaOscuro = useSyncExternalStore(suscribirAlTemaDelSistema, leerTemaDelSistema, () => false)
  if (tema === 'system') return sistemaOscuro
  return tema === 'dark'
}
