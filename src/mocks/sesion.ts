import { PAPELES, type Papel } from '@/entities/sesion/types'
import type { MockHandler } from '@/lib/api/http/mock-transport'

import { problemResponse } from './utils'

/**
 * Sesión de muestra mientras el API no publica `/empresa/sesion/*`. Sirven cualquier contraseña y cualquier código
 * de 6 dígitos. Lo que va antes de la @ elige el papel (`tecnico@…` entra como Técnico); con otra cosa entra como
 * Dirección, que ve todo el menú. Vive en `sessionStorage`: se pierde al cerrar la pestaña.
 */
const LLAVE_SESION = 'datos-de-prueba:sesion-empresa'
const LLAVE_CORREO = 'datos-de-prueba:correo-pendiente'
const OCHO_HORAS = 8 * 60 * 60 * 1000

function papelDelCorreo(correo: string): Papel {
  const usuario = correo.split('@')[0] ?? ''
  return PAPELES.find((papel) => papel === usuario) ?? 'direccion'
}

function sesionDeMuestra(correo: string) {
  return {
    personal: {
      id: 'personal-muestra',
      nombre: 'Persona de prueba',
      correo,
      papeles: [papelDelCorreo(correo)],
    },
    dobleFactorVerificado: true,
    expiraEn: new Date(Date.now() + OCHO_HORAS).toISOString(),
  }
}

export const manejadoresSesion: MockHandler[] = [
  // La cookie CSRF la da el API real. Mientras la sesión sea de muestra, se responde igual que él.
  { method: 'GET', path: '/sesion/csrf', resolve: () => ({ status: 204 }) },
  {
    method: 'GET',
    path: '/empresa/sesion',
    resolve: () => {
      const correo = sessionStorage.getItem(LLAVE_SESION)
      return correo ? { body: sesionDeMuestra(correo) } : problemResponse(401, 'Sin sesión')
    },
  },
  {
    method: 'POST',
    path: '/empresa/sesion/ingresar',
    resolve: ({ body }) => {
      const { correo } = body as { correo: string }
      sessionStorage.setItem(LLAVE_CORREO, correo)
      return { body: { requiereDobleFactor: true, requiereAltaDobleFactor: false } }
    },
  },
  {
    method: 'POST',
    path: '/empresa/sesion/verificar',
    resolve: () => {
      const correo = sessionStorage.getItem(LLAVE_CORREO)
      if (!correo) return problemResponse(401, 'Inicie sesión de nuevo')
      sessionStorage.setItem(LLAVE_SESION, correo)
      sessionStorage.removeItem(LLAVE_CORREO)
      return { body: sesionDeMuestra(correo) }
    },
  },
  {
    method: 'DELETE',
    path: '/empresa/sesion',
    resolve: () => {
      sessionStorage.removeItem(LLAVE_SESION)
      return { status: 204 }
    },
  },
]
