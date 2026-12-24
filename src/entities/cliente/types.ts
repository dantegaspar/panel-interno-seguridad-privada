import { z } from 'zod'

import { i18n } from '@/lib/i18n'
import { REGEXP_CODIGO_AUTENTICADOR } from '@/components/patterns/campo-codigo-autenticador'

/** Diez dígitos en México; al enviar al API se antepone `+52`. */
export const REGEXP_TELEFONO_MX = /^\d{10}$/
const REGEXP_TELEFONO_E164 = /^\+[1-9][0-9]{7,14}$/
const REGEXP_RFC = /^[A-ZÑ&]{3,4}\d{6}[A-Z\d]{3}$/
const REGEXP_CODIGO_POSTAL = /^[0-9]{5}$/
const REGEXP_CLAVE_ENTIDAD = /^(0[1-9]|[12][0-9]|3[0-2])$/
const REGEXP_FECHA_ISO = /^\d{4}-\d{2}-\d{2}$/

export const TIPOS_CLIENTE = ['empresa_administradora', 'junta_vecinal'] as const
export type TipoCliente = (typeof TIPOS_CLIENTE)[number]

export const ESTADOS_CLIENTE = ['activo', 'suspendido', 'dado_de_baja'] as const
export type EstadoCliente = (typeof ESTADOS_CLIENTE)[number]

export const MODALIDADES_TABLETS = ['venta', 'renta', 'prestamo'] as const
export type ModalidadDeTablets = (typeof MODALIDADES_TABLETS)[number]

export const MOTIVOS_BAJA_CLIENTE = [
  'a_pedido_del_cliente',
  'fin_del_contrato',
  'falta_de_pago',
  'otro',
] as const
export type MotivoBajaCliente = (typeof MOTIVOS_BAJA_CLIENTE)[number]

export const TIPOS_EQUIPO_RECUPERAR = ['controlador', 'lector_tags', 'tablet', 'centinela'] as const
export type TipoEquipoRecuperar = (typeof TIPOS_EQUIPO_RECUPERAR)[number]

export const MODALIDADES_EQUIPO_RECUPERAR = ['renta', 'prestamo'] as const
export type ModalidadEquipoRecuperar = (typeof MODALIDADES_EQUIPO_RECUPERAR)[number]

export const esquemaContactoCliente = z.object({
  nombre: z.string(),
  correo: z.string(),
  telefono: z.string(),
})
export type ContactoCliente = z.infer<typeof esquemaContactoCliente>

export const esquemaCliente = z.object({
  id: z.string(),
  razonSocial: z.string(),
  rfc: z.string(),
  tipo: z.enum(TIPOS_CLIENTE),
  contacto: esquemaContactoCliente,
  domicilioFiscal: z.string(),
  estado: z.enum(ESTADOS_CLIENTE),
  creadoEn: z.string(),
})
export type Cliente = z.infer<typeof esquemaCliente>

export const esquemaListaClientes = z.object({
  clientes: z.array(esquemaCliente),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaClientes = z.infer<typeof esquemaListaClientes>

export const esquemaPlanDelContrato = z.object({
  planId: z.string(),
  precioPactadoEnCentavos: z.number().int(),
  maximoVigenteDesde: z.string(),
  precioDesdeElPeriodo: z.string(),
})

export const esquemaPaqueteDelContrato = z.object({
  paqueteId: z.string(),
  precioPactadoEnCentavos: z.number().int(),
})

export const esquemaContrato = z.object({
  id: z.string(),
  clienteId: z.string(),
  plan: esquemaPlanDelContrato,
  paquetes: z.array(esquemaPaqueteDelContrato),
  vigenteDesde: z.string(),
  vigenteHasta: z.string().nullable(),
  modalidadDeTablets: z.enum(MODALIDADES_TABLETS),
  estaAnulado: z.boolean(),
  estaBajoElMinimoDelPlan: z.boolean().optional(),
})
export type Contrato = z.infer<typeof esquemaContrato>

export const esquemaListaContratos = z.array(esquemaContrato)

export const esquemaFichaCliente = esquemaCliente.extend({
  contratos: z.array(esquemaContrato).optional(),
  totalDeFraccionamientos: z.number().int(),
})
export type FichaCliente = z.infer<typeof esquemaFichaCliente>

export const esquemaEquipoPorRecuperar = z.object({
  tipo: z.enum(TIPOS_EQUIPO_RECUPERAR),
  numeroSerie: z.string(),
  fraccionamiento: z.string(),
  modalidad: z.enum(MODALIDADES_EQUIPO_RECUPERAR),
})
export type EquipoPorRecuperar = z.infer<typeof esquemaEquipoPorRecuperar>

export const esquemaRespuestaBajaCliente = z.object({
  equipoPorRecuperar: z.array(esquemaEquipoPorRecuperar),
})
export type RespuestaBajaCliente = z.infer<typeof esquemaRespuestaBajaCliente>

export const esquemaRespuestaAltaFraccionamiento = z.object({
  fraccionamiento: z.object({
    id: z.string(),
    nombre: z.string(),
    domicilio: z.object({
      calle: z.string(),
      numeroExterior: z.string(),
      numeroInterior: z.string().nullable(),
      colonia: z.string(),
      codigoPostal: z.string(),
      municipio: z.string(),
      entidadFederativaClave: z.string(),
    }),
    zonaHoraria: z.string(),
    estaActivo: z.boolean(),
    creadoEn: z.string(),
    actualizadoEn: z.string(),
    tienePerimetro: z.boolean(),
  }),
  cliente: z
    .object({
      clienteId: z.string(),
      razonSocial: z.string(),
    })
    .nullable(),
  administradores: z.array(
    z.object({
      id: z.string(),
      nombre: z.string().nullable(),
      correo: z.string().nullable(),
      puedeGestionarListaRestringida: z.boolean(),
      tieneDobleFactor: z.boolean(),
      desde: z.string(),
    }),
  ),
  correoEnviado: z.boolean(),
})
export type RespuestaAltaFraccionamiento = z.infer<typeof esquemaRespuestaAltaFraccionamiento>

export const esquemaAltaCliente = z.object({
  razonSocial: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('clientes:validacion.razonSocialRequerida') })
    .max(200),
  rfc: z
    .string()
    .trim()
    .refine((valor) => REGEXP_RFC.test(valor.toUpperCase()), {
      error: () => i18n.t('clientes:validacion.rfc'),
    }),
  tipo: z.enum(TIPOS_CLIENTE, { error: () => i18n.t('clientes:validacion.tipoRequerido') }),
  domicilioFiscal: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('clientes:validacion.domicilioFiscalRequerido') })
    .max(300),
  contacto: z.object({
    nombre: z
      .string()
      .trim()
      .min(1, { error: () => i18n.t('clientes:validacion.contactoNombreRequerido') })
      .max(150),
    correo: z
      .string()
      .trim()
      .max(254)
      .pipe(z.email({ error: () => i18n.t('clientes:validacion.correo') })),
    telefono: z
      .string()
      .trim()
      .regex(REGEXP_TELEFONO_MX, { error: () => i18n.t('clientes:validacion.telefono') }),
  }),
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('clientes:validacion.codigo') }),
})
export type DatosAltaCliente = z.infer<typeof esquemaAltaCliente>

export const esquemaEditarCliente = z.object({
  razonSocial: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('clientes:validacion.razonSocialRequerida') })
    .max(200),
  rfc: z
    .string()
    .trim()
    .refine((valor) => REGEXP_RFC.test(valor.toUpperCase()), {
      error: () => i18n.t('clientes:validacion.rfc'),
    }),
  tipo: z.enum(TIPOS_CLIENTE, { error: () => i18n.t('clientes:validacion.tipoRequerido') }),
  domicilioFiscal: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('clientes:validacion.domicilioFiscalRequerido') })
    .max(300),
  contacto: z.object({
    nombre: z
      .string()
      .trim()
      .min(1, { error: () => i18n.t('clientes:validacion.contactoNombreRequerido') })
      .max(150),
    correo: z
      .string()
      .trim()
      .max(254)
      .pipe(z.email({ error: () => i18n.t('clientes:validacion.correo') })),
    telefono: z
      .string()
      .trim()
      .refine((valor) => REGEXP_TELEFONO_MX.test(valor) || REGEXP_TELEFONO_E164.test(valor), {
        error: () => i18n.t('clientes:validacion.telefono'),
      }),
  }),
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('clientes:validacion.codigo') }),
})
export type DatosEditarCliente = z.infer<typeof esquemaEditarCliente>

/** Convierte 10 dígitos nacionales a `+52...` o conserva un teléfono ya en E.164. */
export function normalizarTelefonoCliente(telefono: string): string {
  const limpio = telefono.trim()
  return REGEXP_TELEFONO_MX.test(limpio) ? `+52${limpio}` : limpio
}

/** Prepara el teléfono guardado para editarlo en el formulario (quita `+52` si es nacional de 10 dígitos). */
export function telefonoParaEditar(telefono: string): string {
  return /^\+52\d{10}$/.test(telefono) ? telefono.slice(3) : telefono
}

export const esquemaBajaCliente = z.object({
  motivo: z.enum(MOTIVOS_BAJA_CLIENTE, { error: () => i18n.t('clientes:validacion.motivoRequerido') }),
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('clientes:validacion.codigo') }),
})
export type DatosBajaCliente = z.infer<typeof esquemaBajaCliente>

export const esquemaReactivarCliente = z.object({
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('clientes:validacion.codigo') }),
})
export type DatosReactivarCliente = z.infer<typeof esquemaReactivarCliente>

export const esquemaFormularioContrato = z
  .object({
    planId: z.string().min(1, { error: () => i18n.t('clientes:validacion.planRequerido') }),
    paqueteIds: z.array(z.string()).max(20),
    vigenteDesde: z
      .string()
      .regex(REGEXP_FECHA_ISO, { error: () => i18n.t('clientes:validacion.fechaRequerida') }),
    vigenteHasta: z.string().refine((valor) => valor === '' || REGEXP_FECHA_ISO.test(valor), {
      error: () => i18n.t('clientes:validacion.fechaInvalida'),
    }),
    modalidadDeTablets: z.enum(MODALIDADES_TABLETS, {
      error: () => i18n.t('clientes:validacion.modalidadRequerida'),
    }),
    codigo: z
      .string()
      .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('clientes:validacion.codigo') }),
  })
  .refine((datos) => datos.vigenteHasta === '' || datos.vigenteHasta >= datos.vigenteDesde, {
    path: ['vigenteHasta'],
    error: () => i18n.t('clientes:validacion.fechaFinAnterior'),
  })
export type DatosFormularioContrato = z.infer<typeof esquemaFormularioContrato>

export const esquemaAltaFraccionamientoContrato = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('clientes:validacion.fraccionamientoNombreRequerido') })
    .max(150),
  domicilio: z.object({
    calle: z
      .string()
      .trim()
      .min(1, { error: () => i18n.t('clientes:validacion.calleRequerida') })
      .max(150),
    numeroExterior: z
      .string()
      .trim()
      .min(1, { error: () => i18n.t('clientes:validacion.numeroExteriorRequerido') })
      .max(20),
    numeroInterior: z.string().trim().max(20),
    colonia: z
      .string()
      .trim()
      .min(1, { error: () => i18n.t('clientes:validacion.coloniaRequerida') })
      .max(120),
    codigoPostal: z
      .string()
      .trim()
      .regex(REGEXP_CODIGO_POSTAL, { error: () => i18n.t('clientes:validacion.codigoPostal') }),
    municipio: z
      .string()
      .trim()
      .min(1, { error: () => i18n.t('clientes:validacion.municipioRequerido') })
      .max(120),
    entidadFederativaClave: z.string().regex(REGEXP_CLAVE_ENTIDAD, {
      error: () => i18n.t('clientes:validacion.entidadRequerida'),
    }),
  }),
  zonaHoraria: z.string().trim().max(64),
  administrador: z.object({
    nombre: z
      .string()
      .trim()
      .min(1, { error: () => i18n.t('clientes:validacion.adminNombreRequerido') })
      .max(150),
    correo: z
      .string()
      .trim()
      .max(254)
      .pipe(z.email({ error: () => i18n.t('clientes:validacion.correo') })),
    telefono: z
      .string()
      .trim()
      .regex(REGEXP_TELEFONO_MX, { error: () => i18n.t('clientes:validacion.telefono') }),
  }),
  puedeGestionarListaRestringida: z.boolean(),
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('clientes:validacion.codigo') }),
})
export type DatosAltaFraccionamientoContrato = z.infer<typeof esquemaAltaFraccionamientoContrato>
