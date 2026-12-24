import { z } from 'zod'

import { i18n } from '@/lib/i18n'
import { REGEXP_CODIGO_AUTENTICADOR } from '@/components/patterns/campo-codigo-autenticador'

export const TIPOS_EQUIPO = ['controlador', 'lector_tags', 'tablet', 'centinela'] as const
export type TipoEquipo = (typeof TIPOS_EQUIPO)[number]

export const ESTADOS_EQUIPO = [
  'en_almacen',
  'asignado',
  'instalado',
  'en_reparacion',
  'devuelto',
  'perdido',
  'vendido',
  'dado_de_baja',
] as const
export type EstadoEquipo = (typeof ESTADOS_EQUIPO)[number]

export const MODALIDADES_EQUIPO = ['venta', 'renta', 'prestamo'] as const
export type ModalidadEquipo = (typeof MODALIDADES_EQUIPO)[number]

export const TIPOS_MOVIMIENTO_EQUIPO = [
  'alta',
  'asignacion',
  'instalacion',
  'devolucion',
  'reparacion',
  'perdida',
  'baja',
] as const
export type TipoMovimientoEquipo = (typeof TIPOS_MOVIMIENTO_EQUIPO)[number]

export const MOTIVOS_DEVOLUCION = [
  'fin_del_contrato',
  'a_pedido_del_cliente',
  'cambio_de_equipo',
  'otro',
] as const
export type MotivoDevolucion = (typeof MOTIVOS_DEVOLUCION)[number]

export const MOTIVOS_REPARACION = ['falla', 'garantia', 'mantenimiento', 'otro'] as const
export type MotivoReparacion = (typeof MOTIVOS_REPARACION)[number]

export const MOTIVOS_PERDIDA = ['extravio', 'robo', 'otro'] as const
export type MotivoPerdida = (typeof MOTIVOS_PERDIDA)[number]

export const MOTIVOS_BAJA = ['obsoleto', 'danado_sin_reparacion', 'otro'] as const
export type MotivoBaja = (typeof MOTIVOS_BAJA)[number]

export const MOTIVOS_MOVIMIENTO = [
  'fin_del_contrato',
  'a_pedido_del_cliente',
  'cambio_de_equipo',
  'falla',
  'garantia',
  'mantenimiento',
  'extravio',
  'robo',
  'obsoleto',
  'danado_sin_reparacion',
  'otro',
] as const
export type MotivoMovimiento = (typeof MOTIVOS_MOVIMIENTO)[number]

export const MOTIVOS_REPORTE_EQUIPO = [
  'no_abre_la_pluma',
  'no_lee_tags',
  'la_tablet_no_funciona',
  'el_centinela_no_funciona',
  'danio_visible',
  'otro',
] as const
export type MotivoReporteEquipo = (typeof MOTIVOS_REPORTE_EQUIPO)[number]

export const COSTO_MAXIMO_CENTAVOS = 2_147_483_647
const REGEXP_FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/
const REGEXP_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const REGEXP_NUMERO_SERIE = /^\S+$/
const REGEXP_MONTO_PESOS = /^\d+(?:\.\d{1,2})?$/

export function esTipoEquipo(valor: string | undefined): valor is TipoEquipo {
  return valor !== undefined && (TIPOS_EQUIPO as readonly string[]).includes(valor)
}

export function esEstadoEquipo(valor: string | undefined): valor is EstadoEquipo {
  return valor !== undefined && (ESTADOS_EQUIPO as readonly string[]).includes(valor)
}

export function esUuid(valor: string | undefined): valor is string {
  return valor !== undefined && REGEXP_UUID.test(valor)
}

/** Convierte un monto escrito en pesos (ej. `1250.50`) a centavos enteros sin errores de punto flotante. */
export function pesosACentavos(valor: string): number | null {
  const limpio = valor.trim()
  if (!REGEXP_MONTO_PESOS.test(limpio)) return null
  const [parteEntera = '0', parteDecimal = ''] = limpio.split('.')
  const centavos = Number(parteEntera) * 100 + Number(parteDecimal.padEnd(2, '0'))
  if (!Number.isSafeInteger(centavos) || centavos < 0 || centavos > COSTO_MAXIMO_CENTAVOS) return null
  return centavos
}

/** Convierte centavos enteros a texto editable en pesos (sin separador de miles). */
export function centavosAPesosTexto(centavos: number): string {
  if (centavos % 100 === 0) return String(centavos / 100)
  return (centavos / 100).toFixed(2)
}

export interface MovimientosPermitidos {
  asignar: boolean
  devolver: boolean
  reparar: boolean
  perder: boolean
  darDeBaja: boolean
}

/** Reglas del contrato sobre qué movimientos permite cada estado de un equipo. */
export function movimientosPermitidos(estado: EstadoEquipo): MovimientosPermitidos {
  const conLaEmpresa = estado !== 'vendido' && estado !== 'dado_de_baja'
  return {
    asignar: estado === 'en_almacen' || estado === 'devuelto',
    devolver: estado === 'asignado' || estado === 'instalado' || estado === 'en_reparacion',
    reparar: estado === 'asignado' || estado === 'instalado',
    perder: conLaEmpresa && estado !== 'perdido',
    darDeBaja: conLaEmpresa,
  }
}

export const esquemaAsignacionEquipo = z.object({
  fraccionamientoId: z.string(),
  modalidad: z.enum(MODALIDADES_EQUIPO),
  fecha: z.string(),
  referenciaActa: z.string(),
})
export type AsignacionEquipo = z.infer<typeof esquemaAsignacionEquipo>

export const esquemaEquipo = z.object({
  id: z.string(),
  tipo: z.enum(TIPOS_EQUIPO),
  modelo: z.string(),
  numeroSerie: z.string(),
  costoEnCentavos: z.number().int(),
  estado: z.enum(ESTADOS_EQUIPO),
  asignacion: esquemaAsignacionEquipo.nullable(),
  finGarantia: z.string().nullable(),
  creadoEn: z.string(),
})
export type Equipo = z.infer<typeof esquemaEquipo>

export const esquemaListaEquipos = z.object({
  equipos: z.array(esquemaEquipo),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaEquipos = z.infer<typeof esquemaListaEquipos>

export const esquemaMovimientoEquipo = z.object({
  id: z.string(),
  tipo: z.enum(TIPOS_MOVIMIENTO_EQUIPO),
  estadoAnterior: z.enum(ESTADOS_EQUIPO).nullable(),
  estadoNuevo: z.enum(ESTADOS_EQUIPO),
  fraccionamientoId: z.string().nullable(),
  modalidad: z.enum(MODALIDADES_EQUIPO).nullable(),
  fechaDeEntrega: z.string().nullable(),
  personalId: z.string(),
  ocurridoEn: z.string(),
  referencia: z.string().nullable(),
  motivo: z.enum(MOTIVOS_MOVIMIENTO).nullable(),
})
export type MovimientoEquipo = z.infer<typeof esquemaMovimientoEquipo>

export const esquemaListaMovimientos = z.object({
  movimientos: z.array(esquemaMovimientoEquipo),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaMovimientos = z.infer<typeof esquemaListaMovimientos>

export const esquemaLoteTags = z.object({
  id: z.string(),
  proveedor: z.string(),
  tipoDeTag: z.string(),
  cantidad: z.number().int(),
  entregados: z.number().int(),
  disponibles: z.number().int(),
  creadoEn: z.string(),
})
export type LoteTags = z.infer<typeof esquemaLoteTags>

export const esquemaListaLotesTags = z.object({
  lotes: z.array(esquemaLoteTags),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaLotesTags = z.infer<typeof esquemaListaLotesTags>

export const esquemaEntregaLoteTags = z.object({
  id: z.string(),
  fraccionamientoId: z.string(),
  cantidad: z.number().int(),
  entregadaEn: z.string(),
})
export type EntregaLoteTags = z.infer<typeof esquemaEntregaLoteTags>

export const esquemaListaEntregasLoteTags = z.object({
  entregas: z.array(esquemaEntregaLoteTags),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaEntregasLoteTags = z.infer<typeof esquemaListaEntregasLoteTags>

export const esquemaRespuestaEntregaLoteTags = z.object({
  id: z.string(),
  loteId: z.string(),
  fraccionamientoId: z.string(),
  cantidad: z.number().int(),
  entregadaEn: z.string(),
  disponiblesDelLote: z.number().int(),
})
export type RespuestaEntregaLoteTags = z.infer<typeof esquemaRespuestaEntregaLoteTags>

export const esquemaFraccionamientoAtencion = z.object({
  fraccionamientoId: z.string(),
  nombreFraccionamiento: z.string(),
  controladoresSinLatido: z.array(
    z.object({
      controladorId: z.string(),
      casetaId: z.string(),
      nombreCaseta: z.string(),
      ultimoLatidoEn: z.string().nullable(),
    }),
  ),
  certificadosPorVencer: z.array(
    z.object({
      controladorId: z.string(),
      casetaId: z.string(),
      nombreCaseta: z.string(),
      venceEn: z.string(),
    }),
  ),
  lectoresConProblemas: z.array(
    z.object({
      lectorId: z.string(),
      casetaId: z.string(),
      nombreCaseta: z.string(),
      ultimoLatidoEn: z.string().nullable(),
    }),
  ),
  tabletsSinSincronizar: z.array(
    z.object({
      tabletId: z.string(),
      casetaId: z.string(),
      nombreCaseta: z.string(),
      ultimaSincronizacionEn: z.string().nullable(),
    }),
  ),
})
export type FraccionamientoAtencion = z.infer<typeof esquemaFraccionamientoAtencion>

export const esquemaListaEstadoEquipo = z.object({
  fraccionamientos: z.array(esquemaFraccionamientoAtencion),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaEstadoEquipo = z.infer<typeof esquemaListaEstadoEquipo>

export const esquemaReporteEquipo = z.object({
  id: z.string(),
  fraccionamientoId: z.string(),
  nombreFraccionamiento: z.string(),
  equipoId: z.string().nullable(),
  casetaId: z.string().nullable(),
  nombreCaseta: z.string().nullable(),
  motivo: z.enum(MOTIVOS_REPORTE_EQUIPO),
  texto: z.string(),
  creadoEn: z.string(),
})
export type ReporteEquipo = z.infer<typeof esquemaReporteEquipo>

export const esquemaListaReportesEquipo = z.object({
  reportes: z.array(esquemaReporteEquipo),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaReportesEquipo = z.infer<typeof esquemaListaReportesEquipo>

const campoCodigo = z
  .string()
  .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('inventario:validacion.codigo') })

const campoModelo = z
  .string()
  .trim()
  .min(1, { error: () => i18n.t('inventario:validacion.modeloRequerido') })
  .max(100)

const campoNumeroSerie = z
  .string()
  .trim()
  .min(1, { error: () => i18n.t('inventario:validacion.serieRequerida') })
  .max(100)
  .regex(REGEXP_NUMERO_SERIE, { error: () => i18n.t('inventario:validacion.serieSinEspacios') })

const campoCostoPesos = z
  .string()
  .trim()
  .min(1, { error: () => i18n.t('inventario:validacion.costoRequerido') })
  .refine((valor) => pesosACentavos(valor) !== null, {
    error: () => i18n.t('inventario:validacion.costoInvalido'),
  })

const campoFinGarantia = z
  .string()
  .trim()
  .refine((valor) => valor === '' || REGEXP_FECHA_ISO.test(valor), {
    error: () => i18n.t('inventario:validacion.fechaInvalida'),
  })

const campoReferenciaOpcional = z.string().trim().max(100)

export const esquemaAltaEquipo = z.object({
  tipo: z.enum(TIPOS_EQUIPO, { error: () => i18n.t('inventario:validacion.tipoRequerido') }),
  modelo: campoModelo,
  numeroSerie: campoNumeroSerie,
  costoPesos: campoCostoPesos,
  finGarantia: campoFinGarantia,
  codigo: campoCodigo,
})
export type DatosAltaEquipo = z.infer<typeof esquemaAltaEquipo>

export const esquemaEditarEquipo = z.object({
  modelo: campoModelo,
  numeroSerie: campoNumeroSerie,
  costoPesos: campoCostoPesos,
  finGarantia: campoFinGarantia,
  codigo: campoCodigo,
})
export type DatosEditarEquipo = z.infer<typeof esquemaEditarEquipo>

export interface CambiosEquipo {
  modelo?: string
  numeroSerie?: string
  costoEnCentavos?: number
  finGarantia?: string | null
  codigo: string
}

export const esquemaAsignarEquipo = z.object({
  fraccionamientoId: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('inventario:validacion.fraccionamientoRequerido') }),
  modalidad: z.enum(MODALIDADES_EQUIPO, {
    error: () => i18n.t('inventario:validacion.modalidadRequerida'),
  }),
  fecha: z
    .string()
    .trim()
    .regex(REGEXP_FECHA_ISO, { error: () => i18n.t('inventario:validacion.fechaRequerida') }),
  referenciaActa: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('inventario:validacion.referenciaActaRequerida') })
    .max(100),
  codigo: campoCodigo,
})
export type DatosAsignarEquipo = z.infer<typeof esquemaAsignarEquipo>

export const esquemaDevolverEquipo = z.object({
  motivo: z.enum(MOTIVOS_DEVOLUCION, { error: () => i18n.t('inventario:validacion.motivoRequerido') }),
  referencia: campoReferenciaOpcional,
  codigo: campoCodigo,
})
export type DatosDevolverEquipo = z.infer<typeof esquemaDevolverEquipo>

export const esquemaRepararEquipo = z.object({
  motivo: z.enum(MOTIVOS_REPARACION, { error: () => i18n.t('inventario:validacion.motivoRequerido') }),
  referencia: campoReferenciaOpcional,
  codigo: campoCodigo,
})
export type DatosRepararEquipo = z.infer<typeof esquemaRepararEquipo>

export const esquemaPerdidaEquipo = z.object({
  motivo: z.enum(MOTIVOS_PERDIDA, { error: () => i18n.t('inventario:validacion.motivoRequerido') }),
  referencia: campoReferenciaOpcional,
  codigo: campoCodigo,
})
export type DatosPerdidaEquipo = z.infer<typeof esquemaPerdidaEquipo>

export const esquemaBajaEquipo = z.object({
  motivo: z.enum(MOTIVOS_BAJA, { error: () => i18n.t('inventario:validacion.motivoRequerido') }),
  referencia: campoReferenciaOpcional,
  codigo: campoCodigo,
})
export type DatosBajaEquipo = z.infer<typeof esquemaBajaEquipo>

const campoCantidadTags = z
  .string()
  .trim()
  .regex(/^\d+$/, { error: () => i18n.t('inventario:validacion.cantidadEntera') })
  .refine(
    (valor) => {
      const numero = Number(valor)
      return numero >= 1 && numero <= 100_000
    },
    { error: () => i18n.t('inventario:validacion.cantidadRango') },
  )

export const esquemaAltaLoteTags = z.object({
  proveedor: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('inventario:validacion.proveedorRequerido') })
    .max(100),
  tipoDeTag: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('inventario:validacion.tipoDeTagRequerido') })
    .max(50),
  cantidad: campoCantidadTags,
  codigo: campoCodigo,
})
export type DatosAltaLoteTags = z.infer<typeof esquemaAltaLoteTags>

export const esquemaEntregarTags = z.object({
  fraccionamientoId: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('inventario:validacion.fraccionamientoRequerido') }),
  cantidad: campoCantidadTags,
  codigo: campoCodigo,
})
export type DatosEntregarTags = z.infer<typeof esquemaEntregarTags>

export interface FiltrosListaEquipos {
  pagina: number
  porPagina?: number
  tipo?: TipoEquipo
  estado?: EstadoEquipo
  numeroSerie?: string
  fraccionamientoId?: string
  incluirVendidos?: boolean
}
