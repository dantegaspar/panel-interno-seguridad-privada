import i18next from 'i18next'
import type { z } from 'zod'

import { formatNumber } from '@/utils/format'

/** El texto de un número mal escrito, según lo que Zod dice que esperaba (`invalid_type`). */
function numberTypeMessage(expected: string) {
  // Llegan como `NaN` un campo vacío con `valueAsNumber` y un texto ilegible en un campo apagable.
  if (expected === 'number') return i18next.t('comun:validacion.escribaNumero')
  // Con decimales donde va un entero, Zod 4 dice que esperaba un `int`.
  if (expected === 'int') return i18next.t('comun:validacion.numeroEntero')
  return undefined
}

/**
 * Texto del panel para `too_big` y `too_small` de texto y número, y para un número vacío, mal escrito o con
 * decimales donde va un entero; lo demás sigue con el idioma de Zod.
 */
export const limitMessage: z.core.$ZodErrorMap = (issue) => {
  if (issue.code === 'invalid_type') return numberTypeMessage(issue.expected)
  if (issue.code !== 'too_big' && issue.code !== 'too_small') return undefined
  // Los textos dicen «o menor» y «o mayor»: no sirven para un límite estricto.
  if (!issue.inclusive) return undefined
  const isMaximum = issue.code === 'too_big'
  const limit = Number(isMaximum ? issue.maximum : issue.minimum)
  if (issue.origin === 'string') {
    return i18next.t(isMaximum ? 'comun:validacion.maximoCaracteres' : 'comun:validacion.minimoCaracteres', {
      count: limit,
    })
  }
  if (issue.origin === 'number' || issue.origin === 'int') {
    return i18next.t(isMaximum ? 'comun:validacion.numeroMaximo' : 'comun:validacion.numeroMinimo', {
      limite: formatNumber(limit),
    })
  }
  return undefined
}
