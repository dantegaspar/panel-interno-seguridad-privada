import { slugOf, type FieldViolation, type Problem, type ProblemSlug } from './problem'

/** Cuerpo de error de la API (RFC 9457), validado con Zod en `problem.ts`. */
export type { Problem } from './problem'

/** Error normalizado de la API: siempre trae el estado HTTP y, si existe, el problema (RFC 9457). */
export class ApiError extends Error {
  readonly status: number
  readonly problem: Problem | undefined
  /** El `type` del problema por su nombre corto; `desconocido` si no hay problema, no es de este API o no está en el catálogo. */
  readonly slug: ProblemSlug | 'desconocido'
  /** Errores por campo (`errores` del problema); vacío si no vinieron. */
  readonly fieldErrors: readonly FieldViolation[]
  /** Segundos de `Retry-After` (429), si el API lo mandó. */
  readonly retryAfterSeconds: number | undefined

  constructor(status: number, problem?: Problem, options: { retryAfterSeconds?: number } = {}) {
    super(problem?.title ?? `Error ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
    this.slug = slugOf(problem)
    this.fieldErrors = problem?.errores ?? []
    this.retryAfterSeconds = options.retryAfterSeconds
  }

  get isUnauthorized() {
    return this.status === 401
  }
}
