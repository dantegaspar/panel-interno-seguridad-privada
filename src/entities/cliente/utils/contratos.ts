import type { Contrato } from '../types'

/** Fecha local del navegador en formato `AAAA-MM-DD`, sin corrimiento por UTC. */
export function fechaHoyLocal(fecha = new Date()): string {
  const anio = fecha.getFullYear()
  const mes = String(fecha.getMonth() + 1).padStart(2, '0')
  const dia = String(fecha.getDate()).padStart(2, '0')
  return `${anio}-${mes}-${dia}`
}

export type EstadoContrato = 'anulado' | 'por_iniciar' | 'terminado' | 'vigente'

/** Calcula el estado visible de un contrato a partir de la fecha local actual. */
export function estadoDelContrato(contrato: Contrato, hoy = fechaHoyLocal()): EstadoContrato {
  if (contrato.estaAnulado) return 'anulado'
  if (contrato.vigenteDesde > hoy) return 'por_iniciar'
  if (contrato.vigenteHasta !== null && contrato.vigenteHasta < hoy) return 'terminado'
  return 'vigente'
}

export function contratoEstaVigente(contrato: Contrato, hoy = fechaHoyLocal()): boolean {
  return estadoDelContrato(contrato, hoy) === 'vigente'
}
