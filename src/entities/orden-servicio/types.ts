import { z } from 'zod'

import { i18n } from '@/lib/i18n'
import { REGEXP_CODIGO_AUTENTICADOR } from '@/components/patterns/campo-codigo-autenticador'

export const TIPOS_ORDEN_SERVICIO = [
  'instalacion',
  'reparacion',
  'reemplazo',
  'mantenimiento',
  'recuperacion',
] as const
export type TipoOrdenServicio = (typeof TIPOS_ORDEN_SERVICIO)[number]

export const ESTADOS_ORDEN_SERVICIO = ['abierta', 'cerrada', 'cancelada'] as const
export type EstadoOrdenServicio = (typeof ESTADOS_ORDEN_SERVICIO)[number]

export const MOTIVOS_CANCELACION_ORDEN = [
  'equipo_devuelto_o_perdido',
  'a_pedido_del_cliente',
  'abierta_por_error',
  'otro',
] as const
export type MotivoCancelacionOrden = (typeof MOTIVOS_CANCELACION_ORDEN)[number]

export const TIPOS_RED_LEVANTAMIENTO = ['ethernet', 'wifi', '4g'] as const
export type TipoRedLevantamiento = (typeof TIPOS_RED_LEVANTAMIENTO)[number]

export const MAX_EQUIPOS_ORDEN = 50

const REGEXP_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const REGEXP_DISTANCIA_UN_DECIMAL = /^\d+(?:\.\d)?$/

export function esTipoOrdenServicio(valor: string | undefined): valor is TipoOrdenServicio {
  return valor !== undefined && (TIPOS_ORDEN_SERVICIO as readonly string[]).includes(valor)
}

export function esEstadoOrdenServicio(valor: string | undefined): valor is EstadoOrdenServicio {
  return valor !== undefined && (ESTADOS_ORDEN_SERVICIO as readonly string[]).includes(valor)
}

export function esUuidOrden(valor: string | undefined): valor is string {
  return valor !== undefined && REGEXP_UUID.test(valor)
}

/** Convierte la distancia escrita a número válido (0.1 a 50, con un decimal como máximo). */
export function parsearDistanciaLevantamiento(valor: string): number | null {
  const limpio = valor.trim()
  if (!REGEXP_DISTANCIA_UN_DECIMAL.test(limpio)) return null
  const numero = Number(limpio)
  if (!Number.isFinite(numero) || numero < 0.1 || numero > 50) return null
  return numero
}

export const esquemaOrdenServicio = z.object({
  id: z.string(),
  fraccionamientoId: z.string(),
  tipo: z.enum(TIPOS_ORDEN_SERVICIO),
  casetaId: z.string().nullable(),
  equipos: z.array(z.string()),
  equiposNuevos: z.array(z.string()),
  reporteEquipoId: z.string().nullable(),
  tecnicoId: z.string(),
  estado: z.enum(ESTADOS_ORDEN_SERVICIO),
  abiertaEn: z.string(),
  cerradaEn: z.string().nullable(),
  canceladaEn: z.string().nullable(),
  motivoCancelacion: z.enum(MOTIVOS_CANCELACION_ORDEN).nullable(),
})
export type OrdenServicio = z.infer<typeof esquemaOrdenServicio>

export const esquemaListaOrdenesServicio = z.object({
  ordenes: z.array(esquemaOrdenServicio),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaOrdenesServicio = z.infer<typeof esquemaListaOrdenesServicio>

export const esquemaLevantamiento = z.object({
  id: z.string(),
  fraccionamientoId: z.string(),
  casetaId: z.string().nullable(),
  marcaPluma: z.string(),
  tipoRed: z.enum(TIPOS_RED_LEVANTAMIENTO),
  electricidad: z.string(),
  distanciaLecturaMetros: z.number(),
  personalId: z.string(),
  creadoEn: z.string(),
})
export type Levantamiento = z.infer<typeof esquemaLevantamiento>

export const esquemaListaLevantamientos = z.object({
  levantamientos: z.array(esquemaLevantamiento),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaLevantamientos = z.infer<typeof esquemaListaLevantamientos>

export interface FiltrosListaOrdenesServicio {
  pagina: number
  porPagina?: number
  fraccionamientoId?: string
  tipo?: TipoOrdenServicio
  estado?: EstadoOrdenServicio
}

export const esquemaAbrirOrden = z
  .object({
    fraccionamientoId: z
      .string()
      .trim()
      .min(1, { error: () => i18n.t('ordenes:validacion.fraccionamientoRequerido') }),
    tipo: z.enum(TIPOS_ORDEN_SERVICIO, {
      error: () => i18n.t('ordenes:validacion.tipoRequerido'),
    }),
    casetaId: z.string(),
    equipos: z
      .array(z.string())
      .max(MAX_EQUIPOS_ORDEN, { error: () => i18n.t('ordenes:validacion.equiposMaximo') }),
    equiposNuevos: z
      .array(z.string())
      .max(MAX_EQUIPOS_ORDEN, { error: () => i18n.t('ordenes:validacion.equiposMaximo') }),
    reporteEquipoId: z.string(),
  })
  .superRefine((datos, ctx) => {
    if (datos.tipo !== 'reemplazo') return
    const seleccionados = new Set(datos.equipos)
    if (datos.equiposNuevos.some((id) => !seleccionados.has(id))) {
      ctx.addIssue({
        code: 'custom',
        path: ['equiposNuevos'],
        message: i18n.t('ordenes:validacion.equiposNuevosEnOrden'),
      })
    }
  })
export type DatosAbrirOrden = z.infer<typeof esquemaAbrirOrden>

export interface TabletPorEnlazar {
  equipoId: string
  tabletId: string
}

const campoCodigo = z
  .string()
  .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('ordenes:validacion.codigo') })

export const esquemaCerrarOrden = z.object({
  tablets: z.record(z.string(), z.string().optional()),
  codigo: campoCodigo,
})
export type DatosFormularioCerrarOrden = z.infer<typeof esquemaCerrarOrden>

export interface DatosCerrarOrden {
  codigo: string
  tablets?: TabletPorEnlazar[]
}

export const esquemaCancelarOrden = z
  .object({
    clave: z.enum(MOTIVOS_CANCELACION_ORDEN, {
      error: () => i18n.t('ordenes:validacion.motivoClave'),
    }),
    texto: z.string().max(500),
    codigo: campoCodigo,
  })
  .superRefine((datos, ctx) => {
    const largo = datos.texto.trim().length
    if (datos.clave === 'otro' && largo < 10) {
      ctx.addIssue({
        code: 'custom',
        path: ['texto'],
        message: i18n.t('ordenes:validacion.motivoTextoMinimo'),
      })
      return
    }
    if (largo > 0 && largo < 10) {
      ctx.addIssue({
        code: 'custom',
        path: ['texto'],
        message: i18n.t('ordenes:validacion.motivoTextoMinimo'),
      })
    }
  })
export type DatosCancelarOrden = z.infer<typeof esquemaCancelarOrden>

export const esquemaRegistrarLevantamiento = z.object({
  casetaId: z.string(),
  marcaPluma: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('ordenes:validacion.marcaPlumaRequerida') })
    .max(80),
  tipoRed: z.enum(TIPOS_RED_LEVANTAMIENTO),
  electricidad: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('ordenes:validacion.electricidadRequerida') })
    .max(200),
  distanciaLecturaMetros: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('ordenes:validacion.distanciaRequerida') })
    .refine((valor) => REGEXP_DISTANCIA_UN_DECIMAL.test(valor), {
      error: () => i18n.t('ordenes:validacion.distanciaFormato'),
    })
    .refine((valor) => parsearDistanciaLevantamiento(valor) !== null, {
      error: () => i18n.t('ordenes:validacion.distanciaRango'),
    }),
})
export type DatosRegistrarLevantamiento = z.infer<typeof esquemaRegistrarLevantamiento>
