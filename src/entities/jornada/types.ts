import { z } from 'zod'

import { i18n } from '@/lib/i18n'

export const ZONA_HORARIA_CENTRO_MX = 'America/Mexico_City'
export const MAX_DIAS_RANGO_ASISTENCIA = 93
export const MAX_DIAS_RANGO_COBERTURA = 31
export const ANIO_LIMITES_MIN = 2000
export const ANIO_LIMITES_MAX = 2100

const REGEXP_HORAS_SEMANALES = /^\d+(?:\.\d+)?$/

/** Convierte un texto decimal de horas semanales en número dentro de `[0, 168]`, o `null` si no es válido. */
export function horasSemanalesValidas(valor: string): number | null {
  const limpio = valor.trim()
  if (!REGEXP_HORAS_SEMANALES.test(limpio)) return null
  const numero = Number(limpio)
  if (!Number.isFinite(numero) || numero < 0 || numero > 168) return null
  return numero
}

export const ESTADOS_ASISTENCIA = [
  'asistio',
  'falta',
  'justificada',
  'por_terminar',
  'sin_programar',
] as const
export type EstadoAsistencia = (typeof ESTADOS_ASISTENCIA)[number]

export const esquemaTurnoProgramadoAsistencia = z.object({
  id: z.string(),
  inicio: z.string(),
  fin: z.string(),
  seProgramoDespuesDeEmpezar: z.boolean(),
})
export type TurnoProgramadoAsistencia = z.infer<typeof esquemaTurnoProgramadoAsistencia>

export const esquemaTurnoRealAsistencia = z.object({
  id: z.string(),
  guardiaId: z.string(),
  iniciadoEn: z.string(),
  terminadoEn: z.string().nullable(),
  recibidoEn: z.string(),
  esHoraInformadaPorLaTablet: z.boolean(),
})
export type TurnoRealAsistencia = z.infer<typeof esquemaTurnoRealAsistencia>

export const esquemaFilaAsistencia = z.object({
  fraccionamientoId: z.string(),
  casetaId: z.string(),
  guardiaEmpresaId: z.string().nullable(),
  estado: z.enum(ESTADOS_ASISTENCIA),
  turnoProgramado: esquemaTurnoProgramadoAsistencia.nullable(),
  turnosReales: z.array(esquemaTurnoRealAsistencia),
  esHoraInformadaPorLaTablet: z.boolean(),
  debeRevisarse: z.boolean(),
  retardoMinutos: z.number().int().nullable(),
  minutosTrabajados: z.number().int(),
  minutosCubiertos: z.number().int(),
})
export type FilaAsistencia = z.infer<typeof esquemaFilaAsistencia>

export const esquemaListaAsistencia = z.object({
  filas: z.array(esquemaFilaAsistencia),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaAsistencia = z.infer<typeof esquemaListaAsistencia>

export interface FiltrosAsistencia {
  pagina: number
  porPagina?: number
  fraccionamientoId: string
  desde: string
  hasta: string
  guardiaEmpresaId?: string
  casetaId?: string
}

export const esquemaLimitesJornada = z.object({
  anio: z.number().int(),
  jornadaSemanalHoras: z.number(),
  horasExtraSemanalesHoras: z.number(),
  capturadoEn: z.string(),
})
export type LimitesJornada = z.infer<typeof esquemaLimitesJornada>

export const esquemaCapturaLimitesJornada = z.object({
  jornadaSemanalHoras: z.string().refine((valor) => horasSemanalesValidas(valor) !== null, {
    error: () => i18n.t('jornada:limites.validacionHoras'),
  }),
  horasExtraSemanalesHoras: z.string().refine((valor) => horasSemanalesValidas(valor) !== null, {
    error: () => i18n.t('jornada:limites.validacionHoras'),
  }),
})
export type DatosCapturaLimitesJornada = z.infer<typeof esquemaCapturaLimitesJornada>

export const esquemaHuecoCobertura = z.object({
  desde: z.string(),
  hasta: z.string(),
})
export type HuecoCoberturaApi = z.infer<typeof esquemaHuecoCobertura>

export const esquemaCoberturaDia = z.object({
  casetaId: z.string(),
  fecha: z.string(),
  huecos: z.array(esquemaHuecoCobertura),
})
export type CoberturaDia = z.infer<typeof esquemaCoberturaDia>

export const esquemaCobertura = z.object({
  zonaHoraria: z.string(),
  dias: z.array(esquemaCoberturaDia),
})
export type CoberturaFraccionamiento = z.infer<typeof esquemaCobertura>

export interface FiltrosCobertura {
  fraccionamientoId: string
  desde: string
  hasta: string
  casetaId?: string
}
