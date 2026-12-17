import { z } from 'zod'

import { REGEXP_CODIGO_AUTENTICADOR } from '@/components/patterns/campo-codigo-autenticador'
import { i18n } from '@/lib/i18n'

/** Los papeles del personal de Islas Gower. Deciden qué secciones del menú ve cada persona. */
export const PAPELES = ['direccion', 'operacion', 'tecnico', 'coordinacion', 'soporte', 'cobranza'] as const
export type Papel = (typeof PAPELES)[number]

function esPapel(valor: string): valor is Papel {
  return (PAPELES as readonly string[]).includes(valor)
}

// Se descartan los papeles que el sistema no conoce: si el API agrega uno, entrar no debe romperse.
const esquemaPapeles = z.array(z.string()).transform((papeles) => papeles.filter(esPapel))

export const esquemaSesion = z.object({
  personal: z.object({
    id: z.string(),
    nombre: z.string(),
    correo: z.string(),
    papeles: esquemaPapeles,
  }),
  dobleFactorVerificado: z.boolean(),
  expiraEn: z.string(),
})

export type Sesion = z.infer<typeof esquemaSesion>

export const esquemaRespuestaIngresar = z.object({
  requiereDobleFactor: z.boolean(),
  requiereAltaDobleFactor: z.boolean(),
})

export const esquemaCredenciales = z.object({
  correo: z.email({ error: () => i18n.t('inicioSesion:validacion.correo') }),
  contrasena: z.string().min(1, { error: () => i18n.t('inicioSesion:validacion.contrasena') }),
})

export type Credenciales = z.infer<typeof esquemaCredenciales>

export const esquemaCodigoDobleFactor = z.object({
  codigo: z
    .string()
    .regex(REGEXP_CODIGO_AUTENTICADOR, { error: () => i18n.t('inicioSesion:validacion.codigo') }),
})
