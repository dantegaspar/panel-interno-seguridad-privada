import { useQuery } from '@tanstack/react-query'

import { listarGuardiasFraccionamiento } from '@/entities/guardia-empresa/api/guardia-empresa.api'
import { guardiaEmpresaKeys } from '@/entities/guardia-empresa/hooks/guardia-empresa.keys'
import type { GuardiaFraccionamiento } from '@/entities/guardia-empresa/types'

async function listarTodosLosGuardiasFraccionamiento(
  fraccionamientoId: string,
  signal?: AbortSignal,
): Promise<GuardiaFraccionamiento[]> {
  const todos: GuardiaFraccionamiento[] = []
  for (let pagina = 1; ; pagina += 1) {
    const respuesta = await listarGuardiasFraccionamiento(
      fraccionamientoId,
      { pagina, porPagina: 50 },
      signal,
    )
    todos.push(...respuesta.guardias)
    if (respuesta.guardias.length === 0 || todos.length >= respuesta.total) return todos
  }
}

/** Recorre todas las páginas de guardias vigentes de un fraccionamiento para resolver nombres por id. */
export function useTodosGuardiasFraccionamiento(
  fraccionamientoId: string | null,
  { enabled = true }: { enabled?: boolean } = {},
) {
  return useQuery({
    queryKey: [...guardiaEmpresaKeys.guardias(fraccionamientoId ?? ''), 'todos'] as const,
    queryFn: ({ signal }) => listarTodosLosGuardiasFraccionamiento(fraccionamientoId!, signal),
    enabled: Boolean(fraccionamientoId) && enabled,
  })
}
