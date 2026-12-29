import { z } from 'zod'

import { i18n } from '@/lib/i18n'
import { REGEXP_CODIGO_AUTENTICADOR } from '@/components/patterns/campo-codigo-autenticador'

/** Diez dígitos en México; al enviar al API se antepone `+52`. */
export const REGEXP_TELEFONO_MX = /^\d{10}$/

export const MOTIVOS_BAJA_ADMINISTRADOR = [
  'cambio_de_mesa_directiva',
  'a_pedido_del_cliente',
  'otro',
] as const
export type MotivoBajaAdministrador = (typeof MOTIVOS_BAJA_ADMINISTRADOR)[number]

export const esquemaClienteFraccionamiento = z.object({
  clienteId: z.string(),
  razonSocial: z.string(),
})

export const esquemaFraccionamientoResumen = z.object({
  id: z.string(),
  nombre: z.string(),
  municipio: z.string(),
  estaActivo: z.boolean(),
  creadoEn: z.string(),
  administradoresVigentes: z.number().int(),
  cliente: esquemaClienteFraccionamiento.nullable(),
})
export type FraccionamientoResumen = z.infer<typeof esquemaFraccionamientoResumen>

export const esquemaListaFraccionamientos = z.object({
  fraccionamientos: z.array(esquemaFraccionamientoResumen),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaFraccionamientos = z.infer<typeof esquemaListaFraccionamientos>

export const esquemaDomicilio = z.object({
  calle: z.string(),
  numeroExterior: z.string(),
  numeroInterior: z.string().nullable(),
  colonia: z.string(),
  codigoPostal: z.string(),
  municipio: z.string(),
  entidadFederativaClave: z.string(),
})
export type DomicilioFraccionamiento = z.infer<typeof esquemaDomicilio>

export const esquemaAdministradorFraccionamiento = z.object({
  id: z.string(),
  nombre: z.string().nullable(),
  correo: z.string().nullable(),
  puedeGestionarListaRestringida: z.boolean(),
  tieneDobleFactor: z.boolean(),
  desde: z.string(),
})
export type AdministradorFraccionamiento = z.infer<typeof esquemaAdministradorFraccionamiento>

export const esquemaFichaFraccionamiento = z.object({
  fraccionamiento: z.object({
    id: z.string(),
    nombre: z.string(),
    domicilio: esquemaDomicilio,
    zonaHoraria: z.string(),
    estaActivo: z.boolean(),
    creadoEn: z.string(),
    actualizadoEn: z.string(),
    tienePerimetro: z.boolean(),
    // Tipo local temporal: falta en contracts/api/openapi.json hasta que se actualice el contrato fijado.
    permiteGuardiasPropios: z.boolean().default(false),
  }),
  cliente: esquemaClienteFraccionamiento.nullable(),
  administradores: z.array(esquemaAdministradorFraccionamiento),
})
export type FichaFraccionamiento = z.infer<typeof esquemaFichaFraccionamiento>

export const esquemaPermiteGuardiasPropios = z.object({
  permiteGuardiasPropios: z.boolean(),
  codigo: z
    .string()
    .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('fraccionamientos:validacion.codigo') }),
})
export type DatosPermiteGuardiasPropios = z.infer<typeof esquemaPermiteGuardiasPropios>

export const esquemaRespuestaAltaAdministrador = z.object({
  id: z.string(),
  correoEnviado: z.boolean(),
})
export type RespuestaAltaAdministrador = z.infer<typeof esquemaRespuestaAltaAdministrador>

export const esquemaAltaAdministrador = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('fraccionamientos:validacion.nombreRequerido') })
    .max(150),
  correo: z
    .string()
    .trim()
    .max(254)
    .pipe(z.email({ error: () => i18n.t('fraccionamientos:validacion.correo') })),
  telefono: z
    .string()
    .trim()
    .regex(REGEXP_TELEFONO_MX, { error: () => i18n.t('fraccionamientos:validacion.telefono') }),
  puedeGestionarListaRestringida: z.boolean(),
  codigo: z
    .string()
    .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('fraccionamientos:validacion.codigo') }),
})
export type DatosAltaAdministrador = z.infer<typeof esquemaAltaAdministrador>

export const esquemaBajaAdministrador = z.object({
  clave: z.enum(MOTIVOS_BAJA_ADMINISTRADOR, {
    error: () => i18n.t('fraccionamientos:validacion.motivoClave'),
  }),
  texto: z
    .string()
    .trim()
    .min(10, { error: () => i18n.t('fraccionamientos:validacion.motivoTextoMinimo') })
    .max(500),
  codigo: z
    .string()
    .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('fraccionamientos:validacion.codigo') }),
})
export type DatosBajaAdministrador = z.infer<typeof esquemaBajaAdministrador>

export const esquemaCodigoFraccionamiento = z.object({
  codigo: z
    .string()
    .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('fraccionamientos:validacion.codigo') }),
})
export type DatosCodigoFraccionamiento = z.infer<typeof esquemaCodigoFraccionamiento>

export const esquemaCambioContrato = z.object({
  contratoId: z.string().min(1, { error: () => i18n.t('fraccionamientos:validacion.contratoRequerido') }),
  codigo: z
    .string()
    .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('fraccionamientos:validacion.codigo') }),
})
export type DatosCambioContrato = z.infer<typeof esquemaCambioContrato>

export const TIPOS_EQUIPO_FRACCIONAMIENTO = ['controlador', 'lector_tags', 'tablet', 'centinela'] as const
export type TipoEquipoFraccionamiento = (typeof TIPOS_EQUIPO_FRACCIONAMIENTO)[number]

export const MODALIDADES_EQUIPO_FRACCIONAMIENTO = ['venta', 'renta', 'prestamo'] as const
export type ModalidadEquipoFraccionamiento = (typeof MODALIDADES_EQUIPO_FRACCIONAMIENTO)[number]

export const ESTADOS_EQUIPO_FRACCIONAMIENTO = [
  'en_almacen',
  'asignado',
  'instalado',
  'en_reparacion',
  'devuelto',
  'perdido',
  'vendido',
  'dado_de_baja',
] as const
export type EstadoEquipoFraccionamiento = (typeof ESTADOS_EQUIPO_FRACCIONAMIENTO)[number]

export const esquemaEquipoFraccionamiento = z.object({
  id: z.string(),
  tipo: z.enum(TIPOS_EQUIPO_FRACCIONAMIENTO),
  modelo: z.string(),
  numeroSerie: z.string(),
  modalidad: z.enum(MODALIDADES_EQUIPO_FRACCIONAMIENTO).nullable(),
  estado: z.enum(ESTADOS_EQUIPO_FRACCIONAMIENTO),
  fechaDeEntrega: z.string().nullable(),
  estaPorRecuperar: z.boolean(),
})
export type EquipoFraccionamiento = z.infer<typeof esquemaEquipoFraccionamiento>

/** Un equipo que la empresa debe recoger, con el nombre del fraccionamiento donde está. */
export interface EquipoPorRecuperar extends EquipoFraccionamiento {
  fraccionamiento: string
}

export const esquemaListaEquiposFraccionamiento = z.object({
  equipos: z.array(esquemaEquipoFraccionamiento),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaEquiposFraccionamiento = z.infer<typeof esquemaListaEquiposFraccionamiento>

export const esquemaDesconectarEquipo = z.object({
  tabletId: z.string().optional(),
  codigo: z
    .string()
    .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('fraccionamientos:validacion.codigo') }),
})
export type DatosDesconectarEquipo = z.infer<typeof esquemaDesconectarEquipo>
