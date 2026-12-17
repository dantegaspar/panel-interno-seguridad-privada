import type { LinkProps } from '@tanstack/react-router'
import {
  CalendarCheck,
  HandCoins,
  RadioTower,
  UserPlus,
  UserRoundSearch,
  UserRoundCheck,
  type LucideIcon,
} from 'lucide-react'

import type { Papel } from '@/entities/sesion/types'
import type { shell } from '@/lib/i18n/es-MX/shell'

import { navegacionVisible, type ClaveSeccion } from './navegacion'

export type ClaveAcceso = keyof typeof shell.barra.accesos
export type GrupoAcceso = keyof typeof shell.barra.grupos

export interface AccesoRapido {
  clave: ClaveAcceso
  grupo: GrupoAcceso
  a: LinkProps['to']
  icono: LucideIcon
  /** La sección donde se hace: el acceso solo aparece si la persona la ve en el menú. */
  seccion: ClaveSeccion
}

/** Lo que más se hace en el día, por área. Llevan a la sección; la acción se completa ahí. */
const ACCESOS: readonly AccesoRapido[] = [
  { clave: 'asignarGuardia', grupo: 'operacion', a: '/guardias', icono: UserRoundCheck, seccion: 'guardias' },
  {
    clave: 'resolverAclaraciones',
    grupo: 'operacion',
    a: '/jornada',
    icono: CalendarCheck,
    seccion: 'jornada',
  },
  { clave: 'nuevoCliente', grupo: 'comercial', a: '/clientes', icono: UserPlus, seccion: 'clientes' },
  { clave: 'registrarPago', grupo: 'comercial', a: '/cobranza', icono: HandCoins, seccion: 'cobranza' },
  { clave: 'equipoSinLatido', grupo: 'tecnico', a: '/inventario', icono: RadioTower, seccion: 'inventario' },
  { clave: 'buscarResidente', grupo: 'tecnico', a: '/soporte', icono: UserRoundSearch, seccion: 'soporte' },
]

/** Los accesos que ve alguien con estos papeles, agrupados por área y sin grupos vacíos. */
export function accesosVisibles(papeles: readonly Papel[]): [GrupoAcceso, AccesoRapido[]][] {
  const secciones = new Set(navegacionVisible(papeles).map((elemento) => elemento.seccion))
  const grupos = new Map<GrupoAcceso, AccesoRapido[]>()
  for (const acceso of ACCESOS) {
    if (!secciones.has(acceso.seccion)) continue
    grupos.set(acceso.grupo, [...(grupos.get(acceso.grupo) ?? []), acceso])
  }
  return [...grupos.entries()]
}
