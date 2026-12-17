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

import type { Papel } from '@/entities/sesion/types'
import { isRouteSimulated } from '@/lib/api/client'
import type { ContractRoute } from '@/lib/api/connected-routes'
import type { navegacion } from '@/lib/i18n/es-MX/navegacion'

/** Claves de `navegacion:secciones`: el texto lo resuelve quien dibuja el menú. */
export type ClaveSeccion = keyof typeof navegacion.secciones

export interface ElementoNavegacion {
  seccion: ClaveSeccion
  a: LinkProps['to']
  icono: LucideIcon
  /** Quién la ve; sin papeles, todo el personal. Solo oculta: el API revisa el permiso en cada petición. */
  papeles?: readonly Papel[]
  /** La ruta `GET` del contrato que llena la sección: mientras no esté conectada, la sección lleva el matraz. */
  consulta?: ContractRoute
}

const ELEMENTOS_NAVEGACION: readonly ElementoNavegacion[] = [
  { seccion: 'inicio', a: '/', icono: LayoutDashboard },
  { seccion: 'clientes', a: '/clientes', icono: Handshake, papeles: ['direccion', 'operacion', 'cobranza'] },
  {
    seccion: 'fraccionamientos',
    a: '/fraccionamientos',
    icono: Building2,
    papeles: ['direccion', 'operacion', 'soporte'],
  },
  { seccion: 'inventario', a: '/inventario', icono: Package, papeles: ['direccion', 'operacion', 'tecnico'] },
  { seccion: 'guardias', a: '/guardias', icono: ShieldCheck, papeles: ['direccion', 'coordinacion'] },
  { seccion: 'jornada', a: '/jornada', icono: CalendarClock, papeles: ['direccion', 'coordinacion'] },
  { seccion: 'soporte', a: '/soporte', icono: Headset, papeles: ['direccion', 'soporte'] },
  { seccion: 'cobranza', a: '/cobranza', icono: Wallet, papeles: ['direccion', 'cobranza'] },
]

/** Las secciones que ve alguien con estos papeles, en el orden del menú. */
export function navegacionVisible(papeles: readonly Papel[]): ElementoNavegacion[] {
  return ELEMENTOS_NAVEGACION.filter(
    (elemento) => !elemento.papeles || elemento.papeles.some((papel) => papeles.includes(papel)),
  )
}

/** ¿La sección responde con datos de prueba? Solo si declara su `consulta` y esta no está conectada. */
export function seccionDePrueba(seccion: ClaveSeccion | undefined): boolean {
  const consulta = ELEMENTOS_NAVEGACION.find((elemento) => elemento.seccion === seccion)?.consulta
  return consulta !== undefined && isRouteSimulated('GET', consulta)
}
