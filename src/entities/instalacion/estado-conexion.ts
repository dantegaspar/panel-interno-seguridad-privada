import type { ControladorInstalado } from './types'

/**
 * Estado de un controlador en la pestaña Instalación. Confirmar el certificado no prueba que el
 * aparato se haya conectado: eso solo lo dice su latido (`estaEnLinea` y `ultimoLatidoEn`).
 */
export type EstadoConexionControlador =
  | { tipo: 'certificado-pendiente' }
  | { tipo: 'conexion-sin-verificar' }
  | { tipo: 'sin-conexion-aun' }
  | { tipo: 'conectado' }
  | { tipo: 'desconectado'; desde: string }

export function estadoConexionControlador(
  controlador: Pick<ControladorInstalado, 'tieneCertificado' | 'estaEnLinea' | 'ultimoLatidoEn'>,
): EstadoConexionControlador {
  if (!controlador.tieneCertificado) return { tipo: 'certificado-pendiente' }
  if (controlador.estaEnLinea === undefined) return { tipo: 'conexion-sin-verificar' }
  if (controlador.estaEnLinea) return { tipo: 'conectado' }
  if (!controlador.ultimoLatidoEn) return { tipo: 'sin-conexion-aun' }
  return { tipo: 'desconectado', desde: controlador.ultimoLatidoEn }
}
