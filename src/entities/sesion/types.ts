import { z } from 'zod'

import { REGEXP_CODIGO_AUTENTICADOR } from '@/components/patterns/campo-codigo-autenticador'
import { i18n } from '@/lib/i18n'

/** Los papeles del personal de Islas Gower. Deciden qué secciones del menú ve cada persona. */
export const PAPELES = [
  'direccion',
  'operacion',
  'tecnico',
  'coordinacion_guardias',
  'soporte',
  'cobranza',
] as const
export type Papel = (typeof PAPELES)[number]

function esPapel(valor: string): valor is Papel {
  return (PAPELES as readonly string[]).includes(valor)
}

// Se descartan los papeles que el sistema no conoce: si el API agrega uno, entrar no debe romperse.
const esquemaPapeles = z.array(z.string()).transform((papeles) => papeles.filter(esPapel))

export const esquemaSesion = z.object({
  id: z.string(),
  nombre: z.string(),
  correo: z.string(),
  papeles: esquemaPapeles,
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

export const esquemaCodigoRecuperacion = z.object({
  codigo: z
    .string()
    .trim()
    .min(1, { error: () => i18n.t('inicioSesion:validacion.codigoRecuperacion') })
    .max(32, { error: () => i18n.t('inicioSesion:validacion.codigoRecuperacion') }),
})

export const esquemaCorreo = z.object({
  correo: z.email({ error: () => i18n.t('inicioSesion:validacion.correo') }),
})

/** Reglas de la contraseña del sistema que se pueden revisar en el navegador; la de filtraciones solo la valida el backend. */
export const REGLAS_CONTRASENA = {
  longitud: (valor: string) => valor.length >= 12,
  mayuscula: (valor: string) => /\p{Lu}/u.test(valor),
  minuscula: (valor: string) => /\p{Ll}/u.test(valor),
  numero: (valor: string) => /\d/.test(valor),
  simbolo: (valor: string) => /[^\p{L}\d\s]/u.test(valor),
} as const

export const esquemaNuevaContrasena = z
  .object({
    contrasena: z
      .string()
      .refine((valor) => Object.values(REGLAS_CONTRASENA).every((cumple) => cumple(valor)), {
        error: () => i18n.t('inicioSesion:validacion.contrasenaRequisitos'),
      }),
    contrasenaConfirmacion: z.string(),
  })
  .refine((datos) => datos.contrasena === datos.contrasenaConfirmacion, {
    path: ['contrasenaConfirmacion'],
    error: () => i18n.t('inicioSesion:validacion.contrasenaConfirmacion'),
  })

export type NuevaContrasena = z.infer<typeof esquemaNuevaContrasena>
