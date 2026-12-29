import { z } from 'zod'

import { i18n } from '@/lib/i18n'
import { REGEXP_CODIGO_AUTENTICADOR } from '@/components/patterns/campo-codigo-autenticador'

export const MOTIVOS_RETIRO_GUARDIA = [
  'desempeno',
  'conducta',
  'ausencias',
  'reduccion_de_puestos',
  'otro',
] as const
export type MotivoRetiroGuardia = (typeof MOTIVOS_RETIRO_GUARDIA)[number]

export const esquemaRetiroGuardia = z.object({
  id: z.string(),
  fraccionamientoId: z.string(),
  guardiaId: z.string(),
  motivo: z.enum(MOTIVOS_RETIRO_GUARDIA),
  detalle: z.string(),
  retiradoEn: z.string(),
})
export type RetiroGuardia = z.infer<typeof esquemaRetiroGuardia>

export const esquemaListaRetirosGuardia = z.object({
  retiros: z.array(esquemaRetiroGuardia),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaRetirosGuardia = z.infer<typeof esquemaListaRetirosGuardia>

export const esquemaGuardiaFraccionamiento = z.object({
  id: z.string(),
  nombre: z.string(),
  tieneCuenta: z.boolean(),
  estaVigente: z.boolean(),
  creadoEn: z.string(),
  estaEnLaPlantilla: z.boolean(),
})
export type GuardiaFraccionamiento = z.infer<typeof esquemaGuardiaFraccionamiento>

export const esquemaListaGuardiasFraccionamiento = z.object({
  guardias: z.array(esquemaGuardiaFraccionamiento),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaGuardiasFraccionamiento = z.infer<typeof esquemaListaGuardiasFraccionamiento>

export const esquemaRespuestaRestablecerPin = z.object({
  id: z.string(),
  nombre: z.string(),
  tieneCuenta: z.boolean(),
  estaVigente: z.boolean(),
  creadoEn: z.string(),
  pin: z.string(),
})
export type RespuestaRestablecerPin = z.infer<typeof esquemaRespuestaRestablecerPin>

export const esquemaRestablecerPin = z.object({
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('guardias:validacion.codigo') }),
})
export type DatosRestablecerPin = z.infer<typeof esquemaRestablecerPin>

export const CODIGOS_AVISO_ASIGNACION = ['retirado-antes-por-la-administracion'] as const
export type CodigoAvisoAsignacion = (typeof CODIGOS_AVISO_ASIGNACION)[number]

export const MOTIVOS_FIN_ASIGNACION = [
  'vencimiento',
  'fin_por_coordinacion',
  'baja_en_la_empresa',
  'retiro_por_la_administracion',
] as const
export type MotivoFinAsignacion = (typeof MOTIVOS_FIN_ASIGNACION)[number]

export const esquemaAvisoAsignacion = z.object({
  codigo: z.enum(CODIGOS_AVISO_ASIGNACION),
  texto: z.string(),
})
export type AvisoAsignacion = z.infer<typeof esquemaAvisoAsignacion>

export const esquemaAsignacionConAvisos = z.object({
  id: z.string(),
  fraccionamientoId: z.string(),
  guardiaId: z.string().nullable(),
  inicio: z.string(),
  fin: z.string().nullable(),
  terminadaEn: z.string().nullable(),
  comoTermino: z.enum(MOTIVOS_FIN_ASIGNACION).nullable(),
  avisos: z.array(esquemaAvisoAsignacion),
})
export type AsignacionConAvisos = z.infer<typeof esquemaAsignacionConAvisos>

export const esquemaAsignacionCreada = esquemaAsignacionConAvisos.extend({
  pin: z.string().optional(),
})
export type AsignacionCreada = z.infer<typeof esquemaAsignacionCreada>

export const esquemaCrearAsignacionGuardia = z.object({
  fraccionamientoId: z.string().min(1),
  inicio: z.string().min(1),
  fin: z.string().nullable().optional(),
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('guardias:validacion.codigo') }),
})
export type DatosCrearAsignacionGuardia = z.infer<typeof esquemaCrearAsignacionGuardia>

export const esquemaEnlazarGuardia = z.object({
  fraccionamientoId: z.string().min(1),
  guardiaId: z.string().min(1),
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('guardias:validacion.codigo') }),
})
export type DatosEnlazarGuardia = z.infer<typeof esquemaEnlazarGuardia>

export const esquemaTerminarAsignacionGuardia = z.object({
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('guardias:validacion.codigo') }),
})
export type DatosTerminarAsignacionGuardia = z.infer<typeof esquemaTerminarAsignacionGuardia>
