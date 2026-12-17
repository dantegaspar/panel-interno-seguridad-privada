import { HttpResponse, type JsonBodyType } from 'msw'

import type { Problem, ProblemSlug } from '@/lib/api/http/problem'

import { problemBody } from './error-factories'

// Los errores del API para las pruebas: la respuesta de MSW, y los creadores sin MSW de
// `error-factories.ts`, que es de donde importan las historias.

export { createApiError, createZodError } from './error-factories'

/** La cabecera con que el API manda un problema (RFC 9457). */
export const PROBLEM_HEADERS = { 'content-type': 'application/problem+json' }

/** La respuesta de MSW con un problema con un `type` del catálogo, como la manda el API. */
export function problemHttpResponse(
  status: number,
  slug: ProblemSlug,
  extra: Partial<Problem> = {},
  headers: Record<string, string> = {},
) {
  return HttpResponse.json(problemBody(status, slug, extra) as JsonBodyType, {
    status,
    headers: { ...PROBLEM_HEADERS, ...headers },
  })
}
