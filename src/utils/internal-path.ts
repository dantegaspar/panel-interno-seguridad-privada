import { z } from 'zod'

/** Empieza con `/` y lo que sigue no es otra barra. */
const SINGLE_SLASH_START = /^\/(?![/\\])/

/** La barra invertida o cualquier carácter de control. */
const UNSAFE_CHARACTERS = /[\\\p{Cc}]/u

/**
 * Ruta dentro del panel: empieza con una sola `/`, sin `\` ni caracteres de control. El navegador convierte
 * `\` en `/` y quita tabuladores y saltos de línea: `/\t/ejemplo.test` acabaría en otro sitio.
 */
export function isInternalPath(value: string): boolean {
  return SINGLE_SLASH_START.test(value) && !UNSAFE_CHARACTERS.test(value)
}

/**
 * Las pantallas de acceso y el enlace de activación, que lleva a una de ellas. Sin distinguir mayúsculas, como
 * el router.
 */
const PUBLIC_PATH =
  /^\/(ingresar|verificar|doble-factor|codigos-recuperacion|recuperacion|olvido|definir-contrasena)(\/|$)/i

/** Ruta que no exige sesión. */
export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATH.test(pathname)
}

/**
 * El `pathname` de `value` como lo leerá el router: sin `.` ni `..`, con los `%xx` descifrados, sin barras
 * repetidas y sin la base donde se publica el panel. `null` si un `%xx` está mal escrito.
 */
function routerPathname(value: string): string | null {
  // `URL` resuelve los `.` y `..`.
  const { pathname } = new URL(value, 'http://panel.invalid')
  let decoded: string
  try {
    decoded = decodeURI(pathname).replace(/\/{2,}/g, '/')
  } catch {
    return null
  }
  const base = import.meta.env.BASE_URL.replace(/\/+$/, '')
  const hasBase = base !== '' && `${decoded}/`.toLowerCase().startsWith(`${base.toLowerCase()}/`)
  return hasBase ? decoded.slice(base.length) || '/' : decoded
}

/**
 * Destino al que se puede volver después de entrar: una ruta interna que no sea pública. Volver a una pantalla
 * de acceso no lleva a nada y, si trae su propio `volver`, anida un destino en otro.
 */
function isReturnPath(value: string): boolean {
  if (!isInternalPath(value)) return false
  const pathname = routerPathname(value)
  return pathname !== null && !isPublicPath(pathname)
}

/** La búsqueda de las rutas de acceso: un `volver` que no sirva para volver se descarta. */
export const returnSearchSchema = z.object({
  volver: z.string().refine(isReturnPath).optional().catch(undefined),
})

/**
 * La búsqueda para mandar a ingresar a quien iba a `href`. Sin `volver` si iba al inicio: a donde se llega de
 * todos modos, y así la dirección queda en `/ingresar`.
 */
export function returnSearchFor(href: string): { volver?: string } {
  return href === '/' ? {} : { volver: href }
}

/** Destino al terminar de entrar: la ruta guardada, o el inicio. */
export function safeRedirectTarget(volver: string | undefined): string {
  return volver !== undefined && isReturnPath(volver) ? volver : '/'
}
