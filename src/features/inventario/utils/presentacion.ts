import type { EstadoEquipo, TipoMovimientoEquipo } from '@/entities/equipo/types'
import type { FraccionamientoResumen } from '@/entities/fraccionamiento-empresa/types'
import type { TonoEstado } from '@/components/patterns/chip-estado'

export const TONO_ESTADO_EQUIPO: Record<EstadoEquipo, TonoEstado> = {
  en_almacen: 'neutro',
  asignado: 'info',
  instalado: 'exito',
  en_reparacion: 'aviso',
  devuelto: 'neutro',
  perdido: 'peligro',
  vendido: 'marca',
  dado_de_baja: 'peligro',
}

export const TONO_MOVIMIENTO_EQUIPO: Record<TipoMovimientoEquipo, TonoEstado> = {
  alta: 'neutro',
  asignacion: 'info',
  instalacion: 'exito',
  devolucion: 'neutro',
  reparacion: 'aviso',
  perdida: 'peligro',
  baja: 'peligro',
}

export function mapaNombresFraccionamientos(
  fraccionamientos: readonly FraccionamientoResumen[] | undefined,
): Map<string, string> {
  const mapa = new Map<string, string>()
  for (const fraccionamiento of fraccionamientos ?? []) {
    mapa.set(fraccionamiento.id, fraccionamiento.nombre)
  }
  return mapa
}

export function fechaLocalHoy(): string {
  const ahora = new Date()
  const anio = String(ahora.getFullYear())
  const mes = String(ahora.getMonth() + 1).padStart(2, '0')
  const dia = String(ahora.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}
