import type { ClavePlan } from './clientes'

export interface PlanMaqueta {
  clave: ClavePlan
  minimo: number
  /** `null`: sin máximo. */
  maximo: number | null
  precioMensual: number
  clientes: number
}

/** Ejemplo de la especificación, por confirmar con Pablo. */
export const PLANES: readonly PlanMaqueta[] = [
  { clave: 'basico', minimo: 1, maximo: 1, precioMensual: 4_850, clientes: 3 },
  { clave: 'plus', minimo: 2, maximo: 2, precioMensual: 8_900, clientes: 1 },
  { clave: 'pro', minimo: 3, maximo: 5, precioMensual: 19_500, clientes: 1 },
  { clave: 'empresarial', minimo: 6, maximo: null, precioMensual: 3_600, clientes: 1 },
]

export type ConceptoCargo = 'cuota' | 'renta' | 'dano' | 'mantenimiento' | 'venta'
export type EstadoCargo = 'pagado' | 'pendiente' | 'vencido'

export interface CargoMaqueta {
  id: string
  cliente: string
  concepto: ConceptoCargo
  periodo: string
  vence: string
  monto: number
  estado: EstadoCargo
}

export const CARGOS: readonly CargoMaqueta[] = [
  {
    id: 'car-01',
    cliente: 'Gestión Residencial Altavista',
    concepto: 'cuota',
    periodo: 'Octubre 2026',
    vence: '2026-10-10',
    monto: 8_900,
    estado: 'vencido',
  },
  {
    id: 'car-02',
    cliente: 'Gestión Residencial Altavista',
    concepto: 'cuota',
    periodo: 'Noviembre 2026',
    vence: '2026-11-10',
    monto: 8_900,
    estado: 'vencido',
  },
  {
    id: 'car-03',
    cliente: 'Gestión Residencial Altavista',
    concepto: 'dano',
    periodo: 'Noviembre 2026',
    vence: '2026-11-30',
    monto: 13_400,
    estado: 'vencido',
  },
  {
    id: 'car-04',
    cliente: 'Grupo Administrador Cumbres',
    concepto: 'cuota',
    periodo: 'Diciembre 2026',
    vence: '2026-12-10',
    monto: 25_200,
    estado: 'pagado',
  },
  {
    id: 'car-05',
    cliente: 'Grupo Administrador Cumbres',
    concepto: 'renta',
    periodo: 'Diciembre 2026',
    vence: '2026-12-20',
    monto: 12_400,
    estado: 'pendiente',
  },
  {
    id: 'car-06',
    cliente: 'Junta Vecinal Lomas de San Ángel',
    concepto: 'cuota',
    periodo: 'Diciembre 2026',
    vence: '2026-12-20',
    monto: 4_850,
    estado: 'pendiente',
  },
  {
    id: 'car-07',
    cliente: 'Administradora Bosques del Valle',
    concepto: 'mantenimiento',
    periodo: 'Diciembre 2026',
    vence: '2026-12-10',
    monto: 2_300,
    estado: 'pagado',
  },
]
