import type { LinkProps } from '@tanstack/react-router'
import {
  Building2,
  CalendarClock,
  Handshake,
  Headset,
  LayoutDashboard,
  Package,
  ScrollText,
  ShieldCheck,
  UsersRound,
  Wallet,
  Wrench,
  type LucideIcon,
} from 'lucide-react'

import { puedeVerSeccion, type ClaveSeccion } from '@/entities/sesion/secciones'
import type { Papel } from '@/entities/sesion/types'
import { isRouteSimulated } from '@/lib/api/client'
import type { ContractRoute } from '@/lib/api/connected-routes'

export type { ClaveSeccion }

export interface ElementoNavegacion {
  seccion: ClaveSeccion
  a: LinkProps['to']
  icono: LucideIcon
  /** La ruta `GET` del contrato que llena la sección: mientras no esté conectada, la sección lleva el matraz. */
  consulta?: ContractRoute
  /**
   * Pantalla maquetada que todavía no tiene ruta en el contrato: muestra los datos de `src/mocks/pantallas` y
   * lleva el matraz. Al definir su `consulta`, se quita.
   */
  maqueta?: boolean
}

const ELEMENTOS_NAVEGACION: readonly ElementoNavegacion[] = [
  // Inicio junta varias secciones: la cifra del equipo ya viene del API y lo que sigue de prueba lleva el
  // matraz en su bloque o en su cifra, no en el menú.
  { seccion: 'inicio', a: '/', icono: LayoutDashboard, consulta: '/empresa/estado-equipo' },
  {
    seccion: 'clientes',
    a: '/clientes',
    icono: Handshake,
    consulta: '/empresa/clientes',
  },
  {
    seccion: 'fraccionamientos',
    a: '/fraccionamientos',
    icono: Building2,
    consulta: '/empresa/fraccionamientos',
  },
  {
    seccion: 'inventario',
    a: '/inventario',
    icono: Package,
    consulta: '/empresa/equipos',
  },
  {
    seccion: 'ordenes',
    a: '/ordenes',
    icono: Wrench,
    consulta: '/empresa/ordenes-servicio',
  },
  {
    seccion: 'guardias',
    a: '/guardias',
    icono: ShieldCheck,
    consulta: '/empresa/retiros-guardia',
  },
  {
    seccion: 'jornada',
    a: '/jornada',
    icono: CalendarClock,
    consulta: '/empresa/asistencia',
  },
  { seccion: 'soporte', a: '/soporte', icono: Headset },
  { seccion: 'personal', a: '/personal', icono: UsersRound, consulta: '/empresa/personal' },
  { seccion: 'bitacora', a: '/bitacora', icono: ScrollText, consulta: '/empresa/acciones' },
  { seccion: 'cobranza', a: '/cobranza', icono: Wallet, consulta: '/empresa/planes' },
]

/** Las secciones que ve alguien con estos papeles, en el orden del menú. */
export function navegacionVisible(papeles: readonly Papel[]): ElementoNavegacion[] {
  return ELEMENTOS_NAVEGACION.filter((elemento) => puedeVerSeccion(papeles, elemento.seccion))
}

/** ¿La sección muestra datos de prueba? Si es maqueta, o si declara su `consulta` y esta no está conectada. */
export function seccionDePrueba(seccion: ClaveSeccion | undefined): boolean {
  const elemento = ELEMENTOS_NAVEGACION.find((candidato) => candidato.seccion === seccion)
  if (elemento?.maqueta) return true
  return elemento?.consulta !== undefined && isRouteSimulated('GET', elemento.consulta)
}
