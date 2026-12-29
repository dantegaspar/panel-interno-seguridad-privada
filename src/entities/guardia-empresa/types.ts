import { z } from 'zod'

import { i18n } from '@/lib/i18n'
import type { components, operations } from '@/types/api'
import { REGEXP_CODIGO_AUTENTICADOR } from '@/components/patterns/campo-codigo-autenticador'

/** Tipos generados desde el contrato OpenAPI para la plantilla de guardias. */
export type GuardiaEmpresaEnLista = components['schemas']['GuardiaEmpresaEnListaRespuestaDto']
export type EstadoGuardiaEmpresa = GuardiaEmpresaEnLista['estado']
export type ListaGuardiasEmpresa = components['schemas']['GuardiasEmpresaPaginaRespuestaDto']
export type FichaGuardiaEmpresa = components['schemas']['FichaDeGuardiaEmpresaRespuestaDto']
export type GuardiaEmpresaCambiado = components['schemas']['GuardiaEmpresaCambiadoRespuestaDto']
export type AsignacionGuardiaEmpresa = components['schemas']['AsignacionRespuestaDto']
export type CuerpoAltaGuardiaEmpresa = components['schemas']['CreateGuardiaEmpresaDto']
export type CuerpoCambioGuardiaEmpresa = components['schemas']['UpdateGuardiaEmpresaDto']
export type FiltrosPlantillaGuardias = NonNullable<
  operations['PlantillaGuardiasController_listar']['parameters']['query']
>

export const ESTADOS_GUARDIA_EMPRESA: readonly EstadoGuardiaEmpresa[] = [
  'asignado',
  'sin_asignar',
  'dado_de_baja',
  'baja_incompleta',
]

export const ZONA_HORARIA_GUARDIAS = 'America/Mexico_City'
export const REGEXP_FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/
/** Diez dígitos en México; al enviar al API se antepone `+52`. También se acepta si ya lo trae. */
const REGEXP_TELEFONO_MX = /^(\+52)?\d{10}$/
export const REGEXP_CURP =
  /^[A-Z][AEIOUX][A-Z]{2}\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])[HMX](?:AS|BC|BS|CC|CL|CM|CS|CH|DF|DG|GT|GR|HG|JC|MC|MN|MS|NT|NL|OC|PL|QT|QR|SP|SL|SR|TC|TS|TL|VZ|YN|ZS|NE)[B-DF-HJ-NP-TV-Z]{3}[0-9A-Z]\d$/

/** Fecha de hoy (`AAAA-MM-DD`) en la zona horaria del centro de México. */
export function fechaHoyGuardias(): string {
  const partes = new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA_HORARIA_GUARDIAS,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(new Date())
  const anio = partes.find((parte) => parte.type === 'year')?.value ?? '1970'
  const mes = partes.find((parte) => parte.type === 'month')?.value ?? '01'
  const dia = partes.find((parte) => parte.type === 'day')?.value ?? '01'
  return `${anio}-${mes}-${dia}`
}

/** Comprueba que una cadena `AAAA-MM-DD` corresponda a una fecha real del calendario. */
export function esFechaCalendarioValida(valor: string): boolean {
  if (!REGEXP_FECHA_ISO.test(valor)) return false
  const [anio = 0, mes = 0, dia = 0] = valor.split('-').map(Number)
  const fecha = new Date(Date.UTC(anio, mes - 1, dia))
  return fecha.getUTCFullYear() === anio && fecha.getUTCMonth() === mes - 1 && fecha.getUTCDate() === dia
}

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

export const esquemaAsignacionGuardiaEmpresa: z.ZodType<AsignacionGuardiaEmpresa> = z.object({
  id: z.string(),
  fraccionamientoId: z.string(),
  guardiaId: z.string().nullable(),
  inicio: z.string(),
  fin: z.string().nullable(),
  terminadaEn: z.string().nullable(),
  comoTermino: z.enum(MOTIVOS_FIN_ASIGNACION).nullable(),
})

export const esquemaGuardiaEmpresaEnLista: z.ZodType<GuardiaEmpresaEnLista> = z.object({
  id: z.string(),
  numeroEmpleado: z.string(),
  nombre: z.string(),
  tieneCuenta: z.boolean(),
  estado: z.enum(['asignado', 'sin_asignar', 'dado_de_baja', 'baja_incompleta']),
  fechaAltaLaboral: z.string(),
  fechaBajaLaboral: z.string().nullable(),
  asignacionesVigentes: z.number().int().min(0),
})

export const esquemaListaGuardiasEmpresa: z.ZodType<ListaGuardiasEmpresa> = z.object({
  guardias: z.array(esquemaGuardiaEmpresaEnLista),
  pagina: z.number().int().min(1),
  porPagina: z.number().int().min(1),
  total: z.number().int().min(0),
})

export const esquemaFichaGuardiaEmpresa: z.ZodType<FichaGuardiaEmpresa> = z.object({
  id: z.string(),
  numeroEmpleado: z.string(),
  nombre: z.string(),
  tieneCuenta: z.boolean(),
  estado: z.enum(['asignado', 'sin_asignar', 'dado_de_baja', 'baja_incompleta']),
  fechaAltaLaboral: z.string(),
  fechaBajaLaboral: z.string().nullable(),
  telefono: z.string().nullable(),
  curp: z.string().nullable(),
  avisoCurp: z.string().nullable(),
  puesto: z.string(),
  fechaAceptacionRegistro: z.string().nullable(),
  asignaciones: z.array(esquemaAsignacionGuardiaEmpresa),
})

export const esquemaGuardiaEmpresaCambiado: z.ZodType<GuardiaEmpresaCambiado> = z.object({
  id: z.string(),
  numeroEmpleado: z.string(),
  nombre: z.string(),
  tieneCuenta: z.boolean(),
  estado: z.enum(['asignado', 'sin_asignar', 'dado_de_baja', 'baja_incompleta']),
  fechaAltaLaboral: z.string(),
  fechaBajaLaboral: z.string().nullable(),
  telefono: z.string().nullable(),
  curp: z.string().nullable(),
  avisoCurp: z.string().nullable(),
  puesto: z.string(),
  fechaAceptacionRegistro: z.string().nullable(),
  asignaciones: z.array(esquemaAsignacionGuardiaEmpresa),
  fraccionamientosPendientes: z.array(z.string()),
})

const campoCodigoGuardia = z
  .string()
  .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('guardias:validacion.codigo') })

const campoFechaRequerida = z
  .string()
  .trim()
  .refine(esFechaCalendarioValida, { error: () => i18n.t('guardias:validacion.fechaInvalida') })

const campoFechaOpcionalNoFutura = z
  .string()
  .trim()
  .refine((valor) => valor === '' || esFechaCalendarioValida(valor), {
    error: () => i18n.t('guardias:validacion.fechaInvalida'),
  })
  .refine((valor) => valor === '' || valor <= fechaHoyGuardias(), {
    error: () => i18n.t('guardias:validacion.fechaFutura'),
  })

/** Antepone `+52` a los 10 dígitos que se escriben en el formulario. */
export function normalizarTelefonoGuardia(telefono: string): string {
  const limpio = telefono.trim()
  return /^\d{10}$/.test(limpio) ? `+52${limpio}` : limpio
}

/** Prepara el teléfono guardado para editarlo: quita el `+52` que se agrega al guardar. */
export function telefonoGuardiaParaEditar(telefono: string | null): string {
  return (telefono ?? '').replace(/^\+52(?=\d{10}$)/, '')
}

export const esquemaAltaGuardiaEmpresa = z.object({
  numeroEmpleado: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('guardias:validacion.numeroEmpleadoRequerido') })
    .max(20, { error: () => i18n.t('guardias:validacion.numeroEmpleadoLargo') }),
  nombre: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('guardias:validacion.nombreRequerido') })
    .max(150, { error: () => i18n.t('guardias:validacion.nombreLargo') }),
  telefono: z
    .string()
    .trim()
    .regex(REGEXP_TELEFONO_MX, { error: () => i18n.t('guardias:validacion.telefono') }),
  fechaAltaLaboral: campoFechaRequerida,
  curp: z
    .string()
    .trim()
    .transform((valor) => valor.toUpperCase())
    .pipe(z.string().regex(REGEXP_CURP, { error: () => i18n.t('guardias:validacion.curp') })),
  puesto: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('guardias:validacion.puestoRequerido') })
    .max(100, { error: () => i18n.t('guardias:validacion.puestoLargo') }),
  fechaAceptacionRegistro: campoFechaOpcionalNoFutura,
  codigo: campoCodigoGuardia,
})
export type DatosAltaGuardiaEmpresa = z.input<typeof esquemaAltaGuardiaEmpresa>

export function crearEsquemaEditarGuardiaEmpresa(tieneCuenta: boolean) {
  return z.object({
    nombre: tieneCuenta
      ? z.string()
      : z
          .string()
          .trim()
          .min(1, { error: () => i18n.t('guardias:validacion.nombreRequerido') })
          .max(150, { error: () => i18n.t('guardias:validacion.nombreLargo') }),
    telefono: tieneCuenta
      ? z.string()
      : z
          .string()
          .trim()
          .regex(REGEXP_TELEFONO_MX, { error: () => i18n.t('guardias:validacion.telefono') }),
    fechaAltaLaboral: campoFechaRequerida,
    curp: z
      .string()
      .trim()
      .transform((valor) => valor.toUpperCase())
      .refine((valor) => valor === '' || REGEXP_CURP.test(valor), {
        error: () => i18n.t('guardias:validacion.curp'),
      }),
    puesto: z
      .string()
      .trim()
      .min(1, { error: () => i18n.t('guardias:validacion.puestoRequerido') })
      .max(100, { error: () => i18n.t('guardias:validacion.puestoLargo') }),
    fechaAceptacionRegistro: campoFechaOpcionalNoFutura,
    codigo: campoCodigoGuardia,
  })
}
export type DatosEditarGuardiaEmpresa = z.input<ReturnType<typeof crearEsquemaEditarGuardiaEmpresa>>

export const esquemaBajaGuardiaEmpresa = z.object({
  codigo: campoCodigoGuardia,
})
export type DatosBajaGuardiaEmpresa = z.infer<typeof esquemaBajaGuardiaEmpresa>

export const esquemaFormularioAsignacionGuardia = z
  .object({
    fraccionamientoId: z
      .string()
      .min(1, { error: () => i18n.t('guardias:validacion.fraccionamientoRequerido') }),
    inicio: z
      .string()
      .trim()
      .refine(esFechaCalendarioValida, { error: () => i18n.t('guardias:validacion.fechaInvalida') })
      .refine((valor) => !esFechaCalendarioValida(valor) || valor >= fechaHoyGuardias(), {
        error: () => i18n.t('guardias:validacion.inicioPasado'),
      }),
    fin: z
      .string()
      .trim()
      .refine((valor) => valor === '' || esFechaCalendarioValida(valor), {
        error: () => i18n.t('guardias:validacion.fechaInvalida'),
      }),
    codigo: campoCodigoGuardia,
  })
  .superRefine((valores, contexto) => {
    if (
      valores.fin &&
      esFechaCalendarioValida(valores.inicio) &&
      esFechaCalendarioValida(valores.fin) &&
      valores.fin < valores.inicio
    ) {
      contexto.addIssue({
        code: 'custom',
        path: ['fin'],
        message: i18n.t('guardias:validacion.finAnterior'),
      })
    }
  })
export type DatosFormularioAsignacionGuardia = z.infer<typeof esquemaFormularioAsignacionGuardia>
