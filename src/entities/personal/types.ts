import { z } from 'zod'

import { PAPELES, type Papel } from '@/entities/sesion/types'
import { i18n } from '@/lib/i18n'
import { REGEXP_CODIGO_AUTENTICADOR } from '@/components/patterns/campo-codigo-autenticador'

/** Diez dígitos en México; al enviar al API se antepone `+52`. */
export const REGEXP_TELEFONO_MX = /^\d{10}$/

function esPapel(valor: string): valor is Papel {
  return (PAPELES as readonly string[]).includes(valor)
}

// Se descartan papeles desconocidos para que un papel futuro no rompa el listado.
const esquemaPapeles = z.array(z.string()).transform((papeles) => papeles.filter(esPapel))

export const esquemaPersonaPersonal = z.object({
  id: z.string(),
  nombre: z.string().nullable(),
  correo: z.string().nullable(),
  papeles: esquemaPapeles,
  altaEn: z.string(),
})
export type PersonaPersonal = z.infer<typeof esquemaPersonaPersonal>

export const esquemaListaPersonal = z.object({
  personal: z.array(esquemaPersonaPersonal),
  pagina: z.number().int(),
  porPagina: z.number().int(),
  total: z.number().int(),
})
export type ListaPersonal = z.infer<typeof esquemaListaPersonal>

export const esquemaRespuestaAltaPersonal = z.object({
  id: z.string(),
  papeles: esquemaPapeles,
  yaTieneContrasena: z.boolean(),
  correoEnviado: z.boolean(),
})
export type RespuestaAltaPersonal = z.infer<typeof esquemaRespuestaAltaPersonal>

export const esquemaRespuestaPapeles = z.object({
  id: z.string(),
  papeles: esquemaPapeles,
})
export type RespuestaPapeles = z.infer<typeof esquemaRespuestaPapeles>

export const esquemaAltaPersonal = z.object({
  nombre: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('personal:validacion.nombreRequerido') })
    .max(150),
  correo: z
    .string()
    .trim()
    .max(254)
    .pipe(z.email({ error: () => i18n.t('personal:validacion.correo') })),
  telefono: z
    .string()
    .trim()
    .regex(REGEXP_TELEFONO_MX, { error: () => i18n.t('personal:validacion.telefono') }),
  papeles: z.array(z.enum(PAPELES)).min(1, { error: () => i18n.t('personal:validacion.papelesRequeridos') }),
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('personal:validacion.codigo') }),
})
export type DatosAltaPersonal = z.infer<typeof esquemaAltaPersonal>

export const esquemaCambiarPapeles = z.object({
  papeles: z.array(z.enum(PAPELES)).min(1, { error: () => i18n.t('personal:validacion.papelesRequeridos') }),
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('personal:validacion.codigo') }),
})
export type DatosCambiarPapeles = z.infer<typeof esquemaCambiarPapeles>

export const esquemaBajaPersonal = z.object({
  codigo: z.string().regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('personal:validacion.codigo') }),
})
export type DatosBajaPersonal = z.infer<typeof esquemaBajaPersonal>
