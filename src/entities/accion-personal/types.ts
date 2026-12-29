import { z } from 'zod'

export const PAPELES_ACCION = [
  'direccion',
  'operacion',
  'tecnico',
  'coordinacion_guardias',
  'soporte',
  'cobranza',
] as const
export type PapelAccion = (typeof PAPELES_ACCION)[number]

export const ACCIONES_PERSONAL = [
  'alta_personal',
  'cambio_papeles_personal',
  'baja_personal',
  'primera_direccion_por_consola',
  'alta_cliente',
  'cambio_cliente',
  'alta_contrato',
  'cambio_contrato',
  'cambio_plan_contrato',
  'alta_plan',
  'cambio_precio_plan',
  'alta_paquete',
  'cambio_precio_paquete',
  'alta_fraccionamiento',
  'cambio_contrato_fraccionamiento',
  'alta_administrador',
  'baja_administrador',
  'restablecimiento_doble_factor',
  'reenvio_enlace_contrasena',
  'busqueda_residente',
  'cierre_sesiones_residente',
  'admin_primero_por_consola',
  'admin_crear_por_consola',
  'admin_restablecer_doble_factor_por_consola',
  'centinela_alta_por_consola',
  'centinela_baja_por_consola',
  'alta_centinela',
  'baja_centinela',
  'activacion_guardias_propios',
  'desactivacion_guardias_propios',
  'baja_fraccionamiento',
  'reactivacion_fraccionamiento',
  'baja_cliente',
  'reactivacion_cliente',
  'alta_equipo',
  'cambio_equipo',
  'asignacion_equipo',
  'devolucion_equipo',
  'reparacion_equipo',
  'perdida_equipo',
  'baja_equipo',
  'alta_lote_tags',
  'entrega_tags',
  'levantamiento',
  'apertura_orden_servicio',
  'cierre_orden_servicio',
  'cancelacion_orden_servicio',
  'alta_caseta',
  'alta_controlador',
  'alta_carril',
  'alta_lector_tags',
  'codigo_vinculacion_tablet',
  'codigo_vinculacion_controlador',
  'vinculacion_tablet',
  'confirmacion_certificado_controlador',
  'retiro_certificado_controlador',
  'alta_guardia_empresa',
  'cambio_guardia_empresa',
  'baja_guardia_empresa',
  'asignacion_guardia',
  'fin_asignacion_guardia',
  'enlace_guardia',
  'enlace_cuenta_guardia',
  'restablecimiento_pin_guardia',
  'busqueda_cuenta_plantilla',
  'alta_turno_programado',
  'cambio_turno_programado',
  'quitar_turno_programado',
  'captura_limites_jornada',
  'cambio_expediente_guardia',
  'correccion_marcacion',
  'resolucion_aclaracion',
  'aclaracion_a_peticion',
  'registro_incidencia',
  'anulacion_incidencia',
  'exportacion_jornada',
] as const
export type TipoAccionPersonal = (typeof ACCIONES_PERSONAL)[number]

export const TABLAS_AFECTADAS = [
  'empresa.personal',
  'empresa.clientes',
  'empresa.contratos',
  'empresa.planes',
  'empresa.paquetes',
  'personas.administradores',
  'identidad.usuarios',
  'empresa.equipos',
  'empresa.lotes_tags',
  'empresa.levantamientos',
  'empresa.ordenes_servicio',
  'estructura.casetas',
  'estructura.controladores',
  'estructura.carriles',
  'estructura.lectores_tags',
  'estructura.tablets',
  'empresa.guardias',
  'empresa.asignaciones_guardia',
  'personas.guardias',
  'empresa.turnos_programados',
  'empresa.marcaciones',
  'empresa.aclaraciones_jornada',
  'empresa.incidencias',
  'centinela.centinelas',
] as const

export const MOTIVOS_ACCION_PERSONAL = [
  'cambio_de_mesa_directiva',
  'a_pedido_del_cliente',
  'otro',
  'perdio_su_telefono',
  'fin_del_contrato',
  'falta_de_pago',
  'cambio_de_equipo',
  'falla',
  'garantia',
  'mantenimiento',
  'extravio',
  'robo',
  'obsoleto',
  'danado_sin_reparacion',
  'equipo_devuelto_o_perdido',
  'abierta_por_error',
  'alta_del_guardia',
  'enlace_de_su_cuenta',
  'error_al_marcar',
  'falla_de_la_tablet',
  'salida_sin_pin',
  'aclaracion_del_guardia',
] as const
export type MotivoAccionPersonalClave = (typeof MOTIVOS_ACCION_PERSONAL)[number]

export const esquemaAccionPersonal = z.object({
  id: z.string(),
  ocurridaEn: z.string(),
  personalId: z.string().nullable(),
  papel: z.enum(PAPELES_ACCION).nullable(),
  accion: z.enum(ACCIONES_PERSONAL),
  clienteId: z.string().nullable(),
  fraccionamientoId: z.string().nullable(),
  afectado: z
    .object({
      tabla: z.enum(TABLAS_AFECTADAS),
      id: z.string(),
    })
    .nullable(),
  cambioDePapeles: z
    .object({
      antes: z.array(z.enum(PAPELES_ACCION)),
      despues: z.array(z.enum(PAPELES_ACCION)),
    })
    .nullable(),
  motivo: z
    .object({
      clave: z.enum(MOTIVOS_ACCION_PERSONAL),
      texto: z.string(),
    })
    .nullable(),
})
export type AccionPersonal = z.infer<typeof esquemaAccionPersonal>

export const esquemaListaAccionesPersonal = z.object({
  acciones: z.array(esquemaAccionPersonal),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
  desde: z.string(),
  hasta: z.string(),
})
export type ListaAccionesPersonal = z.infer<typeof esquemaListaAccionesPersonal>

export interface FiltrosAccionesPersonal {
  pagina: number
  porPagina?: number
  desde?: string
  hasta?: string
  clienteId?: string
  fraccionamientoId?: string
  personalId?: string
  accion?: TipoAccionPersonal
}

export const REGEXP_FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/
export const MAX_DIAS_RANGO_BITACORA = 93
export const MAX_RESULTADOS_BITACORA = 5000

/** Cuenta los días inclusivos entre dos fechas `AAAA-MM-DD`, sin verse afectada por horarios de verano. */
export function contarDiasRango(desde: string, hasta: string): number {
  const [y1 = 0, m1 = 1, d1 = 1] = desde.split('-').map(Number)
  const [y2 = 0, m2 = 1, d2 = 1] = hasta.split('-').map(Number)
  const ms1 = Date.UTC(y1, m1 - 1, d1)
  const ms2 = Date.UTC(y2, m2 - 1, d2)
  return Math.round((ms2 - ms1) / 86_400_000) + 1
}

export function esFechaValida(fecha: string): boolean {
  if (!REGEXP_FECHA_ISO.test(fecha)) return false
  const [y = 0, m = 1, d = 1] = fecha.split('-').map(Number)
  const date = new Date(Date.UTC(y, m - 1, d))
  return date.getUTCFullYear() === y && date.getUTCMonth() === m - 1 && date.getUTCDate() === d
}

export function esTipoAccionPersonal(valor: string | undefined): valor is TipoAccionPersonal {
  return valor !== undefined && (ACCIONES_PERSONAL as readonly string[]).includes(valor)
}
