import {
  fechaHoyGuardias,
  type AsignacionGuardiaEmpresa,
  type EstadoGuardiaEmpresa,
} from '@/entities/guardia-empresa/types'
import type { TonoEstado } from '@/components/patterns/chip-estado'

export const TONO_ESTADO_GUARDIA_EMPRESA: Record<EstadoGuardiaEmpresa, TonoEstado> = {
  asignado: 'exito',
  sin_asignar: 'aviso',
  dado_de_baja: 'neutro',
  baja_incompleta: 'peligro',
}

export interface AsignacionesAgrupadas {
  vigentes: AsignacionGuardiaEmpresa[]
  futuras: AsignacionGuardiaEmpresa[]
  terminadas: AsignacionGuardiaEmpresa[]
}

/** Separa las asignaciones en vigentes, futuras y terminadas usando la fecha de hoy en México. */
export function agruparAsignacionesGuardia(
  asignaciones: readonly AsignacionGuardiaEmpresa[],
  hoy: string = fechaHoyGuardias(),
): AsignacionesAgrupadas {
  const vigentes: AsignacionGuardiaEmpresa[] = []
  const futuras: AsignacionGuardiaEmpresa[] = []
  const terminadas: AsignacionGuardiaEmpresa[] = []

  for (const asignacion of asignaciones) {
    if (asignacion.terminadaEn !== null || asignacion.comoTermino !== null) {
      terminadas.push(asignacion)
      continue
    }
    if (asignacion.guardiaId === null || asignacion.inicio > hoy) {
      futuras.push(asignacion)
      continue
    }
    vigentes.push(asignacion)
  }

  return { vigentes, futuras, terminadas }
}

/** Traduce ids de fraccionamientos a nombres legibles sin exponer identificadores técnicos. */
export function formatearFraccionamientosPendientes(
  ids: readonly string[],
  nombresFraccionamientos: ReadonlyMap<string, string>,
  textoDesconocido: string,
): string {
  return ids.map((id) => nombresFraccionamientos.get(id) ?? textoDesconocido).join(', ')
}
