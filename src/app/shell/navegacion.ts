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
  /**
   * Pantalla maquetada que todavía no tiene ruta en el contrato: muestra los datos de `src/mocks/pantallas` y
   * lleva el matraz. Al definir su `consulta`, se quita.
   */
  maqueta?: boolean
}

const ELEMENTOS_NAVEGACION: readonly ElementoNavegacion[] = [
  { seccion: 'inicio', a: '/', icono: LayoutDashboard, maqueta: true },
  {
    seccion: 'clientes',
    a: '/clientes',
    icono: Handshake,
    papeles: ['direccion', 'operacion', 'cobranza'],
    maqueta: true,
  },
  {
    seccion: 'fraccionamientos',
    a: '/fraccionamientos',
    icono: Building2,
    papeles: ['direccion', 'operacion', 'soporte'],
    maqueta: true,
  },
  {
    seccion: 'inventario',
    a: '/inventario',
    icono: Package,
    papeles: ['direccion', 'operacion', 'tecnico'],
    maqueta: true,
  },
  {
    seccion: 'guardias',
    a: '/guardias',
    icono: ShieldCheck,
    papeles: ['direccion', 'coordinacion'],
    maqueta: true,
  },
  {
    seccion: 'jornada',
    a: '/jornada',
    icono: CalendarClock,
    papeles: ['direccion', 'coordinacion'],
    maqueta: true,
  },
  { seccion: 'soporte', a: '/soporte', icono: Headset, papeles: ['direccion', 'soporte'], maqueta: true },
  { seccion: 'cobranza', a: '/cobranza', icono: Wallet, papeles: ['direccion', 'cobranza'], maqueta: true },
]

/** Las secciones que ve alguien con estos papeles, en el orden del menú. */
export function navegacionVisible(papeles: readonly Papel[]): ElementoNavegacion[] {
  return ELEMENTOS_NAVEGACION.filter(
    (elemento) => !elemento.papeles || elemento.papeles.some((papel) => papeles.includes(papel)),
  )
}

/** ¿La sección muestra datos de prueba? Si es maqueta, o si declara su `consulta` y esta no está conectada. */
export function seccionDePrueba(seccion: ClaveSeccion | undefined): boolean {
  const elemento = ELEMENTOS_NAVEGACION.find((candidato) => candidato.seccion === seccion)
  if (elemento?.maqueta) return true
  return elemento?.consulta !== undefined && isRouteSimulated('GET', elemento.consulta)
}
