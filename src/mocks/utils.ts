import { PROBLEM_TYPE_PREFIX, type ProblemSlug } from '@/lib/api/http/problem'

/** Identificador nuevo para un registro simulado. */
export function createMockId(prefix: string) {
  return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
}

/** El `type` que el API manda con cada estado que simulan los mocks. */
const SLUG_BY_STATUS = {
  401: 'no-autenticado',
  404: 'no-encontrado',
  409: 'conflicto',
  422: 'validacion',
} as const satisfies Record<number, ProblemSlug>

/**
 * Problema RFC 9457 para responder un error desde un mock. Lleva un `type` del catálogo, como el API: sin él,
 * el panel lo tomaría por la respuesta de un intermediario y no mostraría su texto.
 */
export function problemResponse(status: keyof typeof SLUG_BY_STATUS, title: string, detail?: string) {
  return { status, body: { type: `${PROBLEM_TYPE_PREFIX}${SLUG_BY_STATUS[status]}`, title, status, detail } }
}
