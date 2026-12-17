import type {
  FilterKeys,
  IsOperationRequestBodyOptional,
  OperationRequestBodyContent,
  PathsWithMethod,
  RequiredKeysOf,
  SuccessResponseJSON,
} from 'openapi-typescript-helpers'

/**
 * Tipos que unen `ApiClient` con el contrato generado (`src/types/schema.d.ts`): con ellos una
 * ruta mal escrita, un parámetro faltante o un cuerpo con otra forma no compilan.
 */

export type ContractMethod = 'get' | 'post' | 'put' | 'patch' | 'delete'

/** Rutas del contrato que aceptan el método dado. */
export type PathsWith<Paths extends object, Method extends ContractMethod> = PathsWithMethod<Paths, Method>

/** La operación (`operations[...]`) que corresponde a una ruta y un método. */
export type OperationOf<Paths, Path extends keyof Paths, Method extends ContractMethod> = FilterKeys<
  Paths[Path],
  Method
>

type ParamsOf<Operation> = Operation extends { parameters: infer OperationParams }
  ? Pick<OperationParams, 'path' & keyof OperationParams> &
      Pick<OperationParams, 'query' & keyof OperationParams>
  : object

/** `params` es obligatorio solo si la ruta tiene parámetros obligatorios (como `{fraccionamientoId}`). */
type WithParams<Operation> =
  RequiredKeysOf<ParamsOf<Operation>> extends never
    ? { params?: ParamsOf<Operation> }
    : { params: ParamsOf<Operation> }

/** `body` es obligatorio solo si la operación declara un cuerpo obligatorio. */
type WithBody<Operation> =
  IsOperationRequestBodyOptional<Operation> extends true
    ? { body?: OperationRequestBodyContent<Operation> }
    : { body: OperationRequestBodyContent<Operation> }

type RequestOptions<Operation> = WithParams<Operation> &
  WithBody<Operation> & {
    /** Cancela la petición; recibe el `signal` que TanStack Query entrega a cada `queryFn`. */
    signal?: AbortSignal
  }

/** Las opciones solo se pueden omitir cuando ninguna es obligatoria (por ejemplo, `GET /sesion`). */
export type RequestArgs<Operation> =
  RequiredKeysOf<RequestOptions<Operation>> extends never
    ? [options?: RequestOptions<Operation>]
    : [options: RequestOptions<Operation>]

/** Lo que responde la operación con un 2xx en JSON; `undefined` si no tiene cuerpo (204). */
export type ResponseOf<Operation> =
  Operation extends Record<string | number, unknown> ? SuccessResponseJSON<Operation> : never
