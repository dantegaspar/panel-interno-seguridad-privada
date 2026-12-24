import type { QueryClient } from '@tanstack/react-query'

import { equipoKeys } from '@/entities/equipo/hooks/equipo.keys'
import { fraccionamientosEmpresaKeys } from '@/entities/fraccionamiento-empresa/hooks/fraccionamientos-empresa.keys'
import type { FraccionamientoResumen } from '@/entities/fraccionamiento-empresa/types'
import { instalacionKeys } from '@/entities/instalacion/hooks/instalacion.keys'
import type { EstadoOrdenServicio } from '@/entities/orden-servicio/types'
import type { TonoEstado } from '@/components/patterns/chip-estado'

export const TONO_ESTADO_ORDEN: Record<EstadoOrdenServicio, TonoEstado> = {
  abierta: 'info',
  cerrada: 'exito',
  cancelada: 'neutro',
}

export function mapaNombresFraccionamientos(
  fraccionamientos: readonly FraccionamientoResumen[] | undefined,
): Map<string, string> {
  return new Map((fraccionamientos ?? []).map((item) => [item.id, item.nombre]))
}

/** Invalida las consultas de fraccionamientos, instalación y equipo que cambian tras abrir, cerrar o cancelar una orden. */
export async function invalidarConsultasOrden(
  queryClient: QueryClient,
  fraccionamientoId: string,
  equipoIds: readonly string[],
): Promise<void> {
  const unicos = [...new Set(equipoIds)]
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: fraccionamientosEmpresaKeys.all }),
    queryClient.invalidateQueries({ queryKey: instalacionKeys.casetas(fraccionamientoId) }),
    queryClient.invalidateQueries({ queryKey: instalacionKeys.ordenesRetiro(fraccionamientoId) }),
    queryClient.invalidateQueries({ queryKey: equipoKeys.listas() }),
    queryClient.invalidateQueries({ queryKey: equipoKeys.atencion() }),
    queryClient.invalidateQueries({ queryKey: equipoKeys.reportes() }),
    ...unicos.flatMap((equipoId) => [
      queryClient.invalidateQueries({ queryKey: equipoKeys.ficha(equipoId) }),
      queryClient.invalidateQueries({ queryKey: equipoKeys.movimientos(equipoId) }),
    ]),
  ])
}
