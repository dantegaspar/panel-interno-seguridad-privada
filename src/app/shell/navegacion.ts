import type { LinkProps } from '@tanstack/react-router'
import {
  Building2,
  CalendarClock,
  Handshake,
  Headset,
  LayoutDashboard,
  Package,
  ShieldCheck,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

import { isRouteSimulated } from '@/lib/api/client'
import type { ContractRoute } from '@/lib/api/connected-routes'
import type { navegacion } from '@/lib/i18n/es-MX/navegacion'

/** Claves de `navegacion:secciones`: el texto lo resuelve quien dibuja el menú. */
export type ClaveSeccion = keyof typeof navegacion.secciones

export interface ElementoNavegacion {
  seccion: ClaveSeccion
  a: LinkProps['to']
  icono: LucideIcon
  /** La ruta `GET` del contrato que llena la sección: mientras no esté conectada, la sección lleva el matraz. */
  consulta?: ContractRoute
}

export const ELEMENTOS_NAVEGACION: readonly ElementoNavegacion[] = [
  { seccion: 'inicio', a: '/', icono: LayoutDashboard },
  { seccion: 'clientes', a: '/clientes', icono: Handshake },
  { seccion: 'fraccionamientos', a: '/fraccionamientos', icono: Building2 },
  { seccion: 'inventario', a: '/inventario', icono: Package },
  { seccion: 'guardias', a: '/guardias', icono: ShieldCheck },
  { seccion: 'jornada', a: '/jornada', icono: CalendarClock },
  { seccion: 'soporte', a: '/soporte', icono: Headset },
  { seccion: 'cobranza', a: '/cobranza', icono: Wallet },
]

/** ¿La sección responde con datos de prueba? Solo si declara su `consulta` y esta no está conectada. */
export function seccionDePrueba(seccion: ClaveSeccion | undefined): boolean {
  const consulta = ELEMENTOS_NAVEGACION.find((elemento) => elemento.seccion === seccion)?.consulta
  return consulta !== undefined && isRouteSimulated('GET', consulta)
}
