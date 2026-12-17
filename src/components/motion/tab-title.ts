import { useEffect } from 'react'

import { i18n } from '@/lib/i18n'

/**
 * Título de la pestaña: el de la pantalla y, mientras hay alertas críticas sin atender, el número de
 * alertas. Con movimiento normal el aviso alterna con el título (nunca más de un cambio por segundo;
 * WCAG 2.3.1 permite hasta 3); con movimiento reducido queda fijo.
 */
let baseTitle = document.title
let criticalCount = 0
let noBlink = false
let showAlert = true
let timerId: number | undefined

function renderTitle() {
  const withAlert = criticalCount > 0 && (noBlink || showAlert)
  document.title = withAlert ? `(${criticalCount}) ${i18n.t('shell:tituloAlerta')} · ${baseTitle}` : baseTitle
}

/** Fija el título de la pantalla actual (por ejemplo, "Alertas"); el nombre del panel se agrega solo. */
export function setDocumentTitle(title: string) {
  baseTitle = `${title} · ${i18n.t('shell:producto')}`
  renderTitle()
}

export function useDocumentTitle(title: string | undefined) {
  useEffect(() => {
    if (title) setDocumentTitle(title)
  }, [title])
}

export function blinkTabTitle(count: number, options: { noBlink?: boolean } = {}) {
  stopTabTitleBlink()
  if (count <= 0) return
  criticalCount = count
  noBlink = options.noBlink ?? false
  showAlert = true
  renderTitle()
  if (noBlink) return

  timerId = window.setInterval(() => {
    showAlert = !showAlert
    renderTitle()
  }, 1000)
}

export function stopTabTitleBlink() {
  if (timerId !== undefined) window.clearInterval(timerId)
  timerId = undefined
  criticalCount = 0
  renderTitle()
}
