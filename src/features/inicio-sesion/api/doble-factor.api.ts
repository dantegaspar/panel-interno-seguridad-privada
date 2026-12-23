import { z } from 'zod'

import { esquemaSesion } from '@/entities/sesion/types'
import { apiClient } from '@/lib/api/client'

const esquemaAltaDobleFactor = z.object({
  otpauthUri: z.string(),
  secreto: z.string(),
})

const esquemaConfirmacionDobleFactor = z.object({
  codigosRecuperacion: z.array(z.string()),
  sesion: esquemaSesion,
})

/**
 * Inicia el alta del segundo factor de autenticación (2FA / TOTP).
 *
 * Genera un nuevo secreto del autenticador y reemplaza el anterior si estaba sin confirmar.
 * Devuelve la URI `otpauth://` para el código QR y la clave manual.
 */
export async function generarAltaDobleFactor() {
  const respuesta = await apiClient.POST('/empresa/sesion/doble-factor/alta')
  return esquemaAltaDobleFactor.parse(respuesta)
}

/**
 * Confirma el alta del segundo factor con el primer código del autenticador.
 *
 * Completa la sesión, entrega los códigos de recuperación por única vez y valida la respuesta con Zod.
 */
export async function confirmarDobleFactor(codigo: string) {
  const respuesta = await apiClient.POST('/empresa/sesion/doble-factor/confirmacion', { body: { codigo } })
  return esquemaConfirmacionDobleFactor.parse(respuesta)
}
