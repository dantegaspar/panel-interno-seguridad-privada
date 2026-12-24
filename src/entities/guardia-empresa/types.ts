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
