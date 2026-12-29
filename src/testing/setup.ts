import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

import { initI18n } from '@/lib/i18n'

initI18n()

class ResizeObserverSinMedidas {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// Lo que jsdom no trae y las pantallas usan: medir el espacio (barra y maestro–detalle), el campo del código, la
// restauración del desplazamiento y la lista de la paleta. Las pruebas que corren en Node no tienen DOM.
if (typeof window !== 'undefined') {
  globalThis.ResizeObserver = ResizeObserverSinMedidas
  document.elementFromPoint = () => null
  window.scrollTo = () => {}
  Element.prototype.scrollIntoView = () => {}
  // Radix Select usa captura de puntero que jsdom no implementa.
  Element.prototype.hasPointerCapture = () => false
  Element.prototype.setPointerCapture = () => {}
  Element.prototype.releasePointerCapture = () => {}
  // jsdom no trae los enlaces locales de imágenes (blob:) que usa la foto del visitante.
  URL.createObjectURL = () => 'blob:prueba'
  URL.revokeObjectURL = () => {}
}

afterEach(() => {
  cleanup()
})
