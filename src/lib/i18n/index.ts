import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'
import { z } from 'zod'

import { recursosEsMX } from './es-MX'
import { limitMessage } from './zod-limits'

/**
 * Configuración de i18next. Por ahora solo existe es-MX; tener los textos comunes centralizados
 * evita que cada pantalla invente su propia etiqueta para la misma acción.
 */
export function initI18n() {
  if (i18next.isInitialized) return i18next
  // Los mensajes por omisión de Zod (los de campos sin texto propio) salen en español, no en inglés, y los de
  // los límites de texto y número y los de un número mal escrito, con las palabras del panel.
  z.config(z.locales.es())
  z.config({ customError: limitMessage })
  void i18next.use(initReactI18next).init({
    lng: 'es-MX',
    fallbackLng: 'es-MX',
    defaultNS: 'comun',
    ns: Object.keys(recursosEsMX),
    resources: { 'es-MX': recursosEsMX },
    interpolation: { escapeValue: false },
    returnNull: false,
  })
  return i18next
}

export { useTranslation } from 'react-i18next'

/**
 * `i18n.t(...)` para los textos que no viven en un componente (mapas de etiquetas, mensajes de validación,
 * avisos). Se lee al usarse, no al importar el módulo: así ya está iniciado.
 */
export { default as i18n } from 'i18next'
