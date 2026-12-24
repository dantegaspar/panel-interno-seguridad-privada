import { z } from 'zod'

import { i18n } from '@/lib/i18n'
import { REGEXP_CODIGO_AUTENTICADOR } from '@/components/patterns/campo-codigo-autenticador'

/** Diez dígitos en México; al enviar al API se antepone `+52`. */
export const REGEXP_TELEFONO_MX = /^\d{10}$/

/** Diez dígitos seguidos o separados por espacios o guiones (incluye teléfonos con formato). */
export const REGEXP_DIEZ_DIGITOS = /(?:\d[\s-]*){9}\d/

export const MOTIVOS_SOPORTE_RESIDENTE = ['perdio_su_telefono', 'a_pedido_del_cliente', 'otro'] as const
export type MotivoSoporteResidente = (typeof MOTIVOS_SOPORTE_RESIDENTE)[number]

export const TIPOS_RESIDENTE = ['residente', 'propietario'] as const
export const ESTADOS_VINCULO_RESIDENTE = ['aprobado', 'pendiente', 'dado_de_baja'] as const

export const esquemaResultadoBusquedaResidente = z.object({
  residenteId: z.string(),
  tipo: z.enum(TIPOS_RESIDENTE),
  vinculo: z.enum(ESTADOS_VINCULO_RESIDENTE),
  dispositivoVinculadoDesde: z.string().nullable(),
})
export type ResultadoBusquedaResidente = z.infer<typeof esquemaResultadoBusquedaResidente>

export const esquemaRespuestaReenvioEnlace = z.object({
  correoEnviado: z.boolean(),
})
export type RespuestaReenvioEnlace = z.infer<typeof esquemaRespuestaReenvioEnlace>

function tieneDiezDigitosOTelefono(texto: string, telefono?: string): boolean {
  if (REGEXP_DIEZ_DIGITOS.test(texto)) return true
  if (telefono) {
    const limpio = texto.replace(/[\s-]/g, '')
    if (limpio.includes(telefono)) return true
  }
  return false
}

export const esquemaBusquedaResidente = z
  .object({
    fraccionamientoId: z
      .string()
      .min(1, { error: () => i18n.t('soporte:validacion.fraccionamientoRequerido') }),
    telefono: z
      .string()
      .trim()
      .regex(REGEXP_TELEFONO_MX, { error: () => i18n.t('soporte:validacion.telefono') }),
    clave: z.enum(MOTIVOS_SOPORTE_RESIDENTE, {
      error: () => i18n.t('soporte:validacion.motivoClave'),
    }),
    texto: z
      .string()
      .trim()
      .min(10, { error: () => i18n.t('soporte:validacion.motivoTextoMinimo') })
      .max(500, { error: () => i18n.t('soporte:validacion.motivoTextoMaximo') }),
  })
  .superRefine((datos, ctx) => {
    if (tieneDiezDigitosOTelefono(datos.texto, datos.telefono)) {
      ctx.addIssue({
        code: 'custom',
        path: ['texto'],
        message: i18n.t('soporte:validacion.motivoSinTelefono'),
      })
    }
  })
export type DatosBusquedaResidente = z.infer<typeof esquemaBusquedaResidente>

export const esquemaCierreSesionesResidente = z.object({
  clave: z.enum(MOTIVOS_SOPORTE_RESIDENTE, {
    error: () => i18n.t('soporte:validacion.motivoClave'),
  }),
  texto: z
    .string()
    .trim()
    .min(10, { error: () => i18n.t('soporte:validacion.motivoTextoMinimo') })
    .max(500, { error: () => i18n.t('soporte:validacion.motivoTextoMaximo') })
    .refine((texto) => !tieneDiezDigitosOTelefono(texto), {
      error: () => i18n.t('soporte:validacion.motivoSinDiezDigitos'),
    }),
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('soporte:validacion.codigo') }),
})
export type DatosCierreSesionesResidente = z.infer<typeof esquemaCierreSesionesResidente>

export const esquemaCodigoSoporte = z.object({
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('soporte:validacion.codigo') }),
})
export type DatosCodigoSoporte = z.infer<typeof esquemaCodigoSoporte>
