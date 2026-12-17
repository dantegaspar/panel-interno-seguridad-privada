import { z } from 'zod'

import { ApiError } from '@/lib/api/http/api-error'
import { PROBLEM_TYPE_PREFIX, type Problem, type ProblemSlug } from '@/lib/api/http/problem'

// Cómo arman las pruebas y las historias los errores del API. Sin MSW, que solo se usa en Vitest: lo que
// responde con MSW está en `problems.ts`. Vive en `lib/` porque las pruebas y las historias de la base
// compartida no pueden importar de `src/testing/` (regla de capas).

/** El cuerpo de un problema (RFC 9457) con un `type` del catálogo. */
export function problemBody(status: number, slug: ProblemSlug, extra: Partial<Problem>) {
  return { type: `${PROBLEM_TYPE_PREFIX}${slug}`, status, ...extra }
}

/** El `ApiError` que lanza el cliente ante un problema con un `type` del catálogo. */
export function createApiError(
  status: number,
  slug: ProblemSlug,
  extra: Partial<Problem> = {},
  options?: { retryAfterSeconds?: number },
) {
  return new ApiError(status, problemBody(status, slug, extra), options)
}

/** Un `ZodError`, como el de una respuesta que no cumple su esquema. */
export function createZodError(): z.ZodError {
  const result = z.object({ id: z.string() }).safeParse({ id: 1 })
  if (result.success) throw new Error('la prueba necesita un ZodError')
  return result.error
}
