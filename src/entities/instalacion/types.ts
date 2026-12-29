import { z } from 'zod'

import { i18n } from '@/lib/i18n'
import type { components } from '@/types/api'
import { REGEXP_CODIGO_AUTENTICADOR } from '@/components/patterns/campo-codigo-autenticador'

export const TIPOS_RED_CASETA = ['ethernet', 'wifi', '4g'] as const
export type TipoRedCaseta = (typeof TIPOS_RED_CASETA)[number]

export const TIPOS_CARRIL = ['vehicular', 'peatonal'] as const
export type TipoCarril = (typeof TIPOS_CARRIL)[number]

export const SENTIDOS_CARRIL = ['entrada', 'salida'] as const
export type SentidoCarril = (typeof SENTIDOS_CARRIL)[number]

export const USOS_CARRIL = ['compartido', 'exclusivo'] as const
export type UsoCarril = (typeof USOS_CARRIL)[number]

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

export const esquemaLectorInstalado = z.object({
  id: z.string(),
  carrilId: z.string(),
  numeroSerie: z.string(),
  modelo: z.string(),
})
export type LectorInstalado = z.infer<typeof esquemaLectorInstalado>

export const esquemaCarrilInstalado = z.object({
  id: z.string(),
  nombre: z.string(),
  tipo: z.enum(TIPOS_CARRIL),
  sentido: z.enum(SENTIDOS_CARRIL),
  controladorId: z.string().nullable(),
  numeroRelevador: z.number().int().nullable(),
  lectorTag: esquemaLectorInstalado.nullable(),
})
export type CarrilInstalado = z.infer<typeof esquemaCarrilInstalado>

export const esquemaControladorInstalado = z.object({
  id: z.string(),
  numeroSerie: z.string(),
  modelo: z.string(),
  /** Solo dice que la vinculación quedó confirmada; no que el aparato se haya conectado. */
  tieneCertificado: z.boolean(),
  /**
   * Conexión real (latido del aparato). El API todavía no los entrega en la lista de casetas;
   * mientras falten, el panel no afirma que el controlador esté conectado.
   */
  estaEnLinea: z.boolean().optional(),
  ultimoLatidoEn: z.string().nullable().optional(),
})
export type ControladorInstalado = z.infer<typeof esquemaControladorInstalado>

export const esquemaTabletInstalada = z.object({
  id: z.string(),
  nombre: z.string(),
  estaActivada: z.boolean(),
  estaRegistrada: z.boolean(),
  creadoEn: z.string(),
})
export type TabletInstalada = z.infer<typeof esquemaTabletInstalada>

export const esquemaCasetaInstalada = z.object({
  id: z.string(),
  nombre: z.string(),
  tipoRed: z.enum(TIPOS_RED_CASETA),
  carriles: z.array(esquemaCarrilInstalado),
  controladores: z.array(esquemaControladorInstalado),
  tablets: z.array(esquemaTabletInstalada),
})
export type CasetaInstalada = z.infer<typeof esquemaCasetaInstalada>

export const esquemaCasetasInstalacion = z.object({
  casetas: z.array(esquemaCasetaInstalada),
})
export type CasetasInstalacion = z.infer<typeof esquemaCasetasInstalacion>

export const esquemaRespuestaAltaCaseta = z.object({
  id: z.string(),
  nombre: z.string(),
  tipoRed: z.enum(TIPOS_RED_CASETA),
})
export type RespuestaAltaCaseta = z.infer<typeof esquemaRespuestaAltaCaseta>

export const esquemaCodigoVinculacionTabletRespuesta = z.object({
  codigo: z.string(),
  expiraEn: z.string(),
})
export type CodigoVinculacionTabletRespuesta = z.infer<typeof esquemaCodigoVinculacionTabletRespuesta>

export const esquemaCodigoVinculacionControladorRespuesta = z.object({
  codigo: z.string(),
  venceEn: z.string(),
})
export type CodigoVinculacionControladorRespuesta = z.infer<
  typeof esquemaCodigoVinculacionControladorRespuesta
>

export const esquemaControladorConectado = z.object({
  id: z.string(),
  casetaId: z.string(),
  certificadoVenceEn: z.string().nullable(),
})
export type ControladorConectado = z.infer<typeof esquemaControladorConectado>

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

const campoCodigo = z
  .string()
  .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('instalacion:validacion.codigo') })

export const esquemaAltaCaseta = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('instalacion:validacion.nombreRequerido') })
    .max(100),
  tipoRed: z.enum(TIPOS_RED_CASETA),
  codigo: campoCodigo,
})
export type DatosAltaCaseta = z.infer<typeof esquemaAltaCaseta>

export const esquemaAltaControlador = z.object({
  equipoId: z.string().min(1, { error: () => i18n.t('instalacion:validacion.equipoRequerido') }),
  modelo: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('instalacion:validacion.modeloRequerido') })
    .max(80),
  tieneRespaldo4g: z.boolean(),
  codigo: campoCodigo,
})
export type DatosAltaControlador = z.infer<typeof esquemaAltaControlador>

export const esquemaAltaCarril = z
  .object({
    nombre: z
      .string()
      .trim()
      .min(1, { error: () => i18n.t('instalacion:validacion.nombreRequerido') })
      .max(60),
    tipo: z.enum(TIPOS_CARRIL),
    sentido: z.enum(SENTIDOS_CARRIL),
    uso: z.enum(USOS_CARRIL),
    controladorId: z.string(),
    numeroRelevador: z.string().trim(),
    tieneSenalesEstado: z.boolean(),
    codigo: campoCodigo,
  })
  .superRefine((datos, ctx) => {
    if (!datos.controladorId) return
    const numero = Number(datos.numeroRelevador)
    if (!/^\d+$/.test(datos.numeroRelevador) || numero < 1 || numero > 16) {
      ctx.addIssue({
        code: 'custom',
        path: ['numeroRelevador'],
        message: i18n.t('instalacion:validacion.relevador'),
      })
    }
  })
export type DatosAltaCarril = z.infer<typeof esquemaAltaCarril>

export const esquemaAltaLector = z.object({
  equipoId: z.string().min(1, { error: () => i18n.t('instalacion:validacion.equipoRequerido') }),
  modelo: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('instalacion:validacion.modeloRequerido') })
    .max(80),
  numeroPuerto: z
    .string()
    .trim()
    .refine((valor) => /^\d+$/.test(valor) && Number(valor) >= 1 && Number(valor) <= 16, {
      error: () => i18n.t('instalacion:validacion.puerto'),
    }),
  codigo: campoCodigo,
})
export type DatosAltaLector = z.infer<typeof esquemaAltaLector>

export const esquemaCodigoVinculacionTablet = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('instalacion:validacion.nombreRequerido') })
    .max(60),
  codigo: campoCodigo,
})
export type DatosCodigoVinculacionTablet = z.infer<typeof esquemaCodigoVinculacionTablet>

export const esquemaCodigoVinculacionControlador = z.object({
  codigo: campoCodigo,
})
export type DatosCodigoVinculacionControlador = z.infer<typeof esquemaCodigoVinculacionControlador>

/** Longitud hexadecimal exacta que exige la confirmación de vinculación del controlador. */
export const LONGITUD_HUELLA_CONTROLADOR = 16

const REGEXP_HUELLA_CONTROLADOR = new RegExp(`^[0-9a-fA-F]{${LONGITUD_HUELLA_CONTROLADOR}}$`)

export const esquemaConfirmarVinculacion = z.object({
  huella: z
    .string()
    .trim()
    .refine((valor) => REGEXP_HUELLA_CONTROLADOR.test(valor.replace(/\s+/g, '')), {
      error: () => i18n.t('instalacion:validacion.huella'),
    }),
  codigo: campoCodigo,
})
export type DatosConfirmarVinculacion = z.infer<typeof esquemaConfirmarVinculacion>

export const esquemaRetirarCertificado = z.object({
  ordenServicioId: z.string().min(1, { error: () => i18n.t('instalacion:validacion.ordenRequerida') }),
  equipoNuevoId: z.string().optional(),
  codigo: campoCodigo,
})
export type DatosRetirarCertificado = z.infer<typeof esquemaRetirarCertificado>

type EquipoCentinelaApi = components['schemas']['EquipoDeCentinelaRespuestaDto']
type CentinelaApi = components['schemas']['CentinelaDeEmpresaRespuestaDto']
type ListaCentinelasApi = components['schemas']['PaginaDeCentinelasDeEmpresaRespuestaDto']
type CentinelaDadoDeAltaApi = components['schemas']['CentinelaDadoDeAltaRespuestaDto']

export const ESTADOS_CENTINELA = [
  'fuera_de_servicio',
  'disponible',
  'en_rondin',
  'en_revision',
  'cargando',
] as const satisfies readonly CentinelaApi['estado'][]
export type EstadoCentinela = CentinelaApi['estado']

/** Controles bidireccionales prohibidos en el nombre del Centinela por el contrato. */
const REGEXP_CONTROLES_BIDI = /[\u202A-\u202E\u2066-\u2069\u200E\u200F\u061C]/

export const esquemaEquipoCentinela = z.object({
  id: z.string(),
  modelo: z.string(),
  numeroSerie: z.string(),
}) satisfies z.ZodType<EquipoCentinelaApi>
export type EquipoCentinela = z.infer<typeof esquemaEquipoCentinela>

export const esquemaCentinela = z.object({
  id: z.string(),
  nombre: z.string(),
  estado: z.enum(ESTADOS_CENTINELA),
  estadoCambiadoEn: z.string(),
  equipo: esquemaEquipoCentinela.nullable(),
}) satisfies z.ZodType<CentinelaApi>
export type CentinelaInstalado = z.infer<typeof esquemaCentinela>

export const esquemaListaCentinelas = z.object({
  centinelas: z.array(esquemaCentinela),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
}) satisfies z.ZodType<ListaCentinelasApi>
export type ListaCentinelas = z.infer<typeof esquemaListaCentinelas>

export const esquemaCentinelaDadoDeAlta = z.object({
  id: z.string(),
  nombre: z.string(),
  estado: z.literal('fuera_de_servicio'),
  estadoCambiadoEn: z.string(),
  equipo: esquemaEquipoCentinela,
}) satisfies z.ZodType<CentinelaDadoDeAltaApi>
export type CentinelaDadoDeAlta = z.infer<typeof esquemaCentinelaDadoDeAlta>

export const esquemaAltaCentinela = z.object({
  equipoId: z.string().min(1, { error: () => i18n.t('instalacion:validacion.equipoRequerido') }),
  nombre: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('instalacion:validacion.nombreRequerido') })
    .max(60)
    .refine((valor) => !REGEXP_CONTROLES_BIDI.test(valor), {
      error: () => i18n.t('instalacion:centinelas.validacion.nombreCaracteres'),
    }),
  codigo: campoCodigo,
})
export type DatosAltaCentinela = z.infer<typeof esquemaAltaCentinela>

export const esquemaBajaCentinela = z.object({
  codigo: campoCodigo,
})
export type DatosBajaCentinela = z.infer<typeof esquemaBajaCentinela>
