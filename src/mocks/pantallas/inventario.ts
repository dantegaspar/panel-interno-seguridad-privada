export type TipoEquipo = 'controlador' | 'lector' | 'tablet' | 'centinela'
export type EstadoEquipo = 'almacen' | 'asignado' | 'instalado' | 'reparacion' | 'vendido' | 'perdido'
export type Modalidad = 'venta' | 'renta' | 'prestamo'

export interface EquipoMaqueta {
  id: string
  tipo: TipoEquipo
  modelo: string
  serie: string
  estado: EstadoEquipo
  modalidad: Modalidad | null
  fraccionamiento: string | null
  desde: string
}

export const EQUIPOS: readonly EquipoMaqueta[] = [
  {
    id: 'eq-01',
    tipo: 'controlador',
    modelo: 'IG-Pluma C2',
    serie: 'C2-24-00118',
    estado: 'instalado',
    modalidad: 'renta',
    fraccionamiento: 'Bosques del Valle I',
    desde: '2026-08-04',
  },
  {
    id: 'eq-02',
    tipo: 'controlador',
    modelo: 'IG-Pluma C2',
    serie: 'C2-24-00131',
    estado: 'instalado',
    modalidad: 'renta',
    fraccionamiento: 'Bosques del Valle II',
    desde: '2026-09-12',
  },
  {
    id: 'eq-03',
    tipo: 'tablet',
    modelo: 'Galaxy Tab A9+',
    serie: 'R9TW30KLM2A',
    estado: 'vendido',
    modalidad: 'venta',
    fraccionamiento: 'Lomas de San Ángel',
    desde: '2026-07-21',
  },
  {
    id: 'eq-04',
    tipo: 'tablet',
    modelo: 'Galaxy Tab A9+',
    serie: 'R9TW30KLQ7F',
    estado: 'asignado',
    modalidad: 'renta',
    fraccionamiento: 'Hacienda Los Olivos',
    desde: '2026-12-10',
  },
  {
    id: 'eq-05',
    tipo: 'lector',
    modelo: 'UHF LR-900',
    serie: 'LR9-0045',
    estado: 'instalado',
    modalidad: 'prestamo',
    fraccionamiento: 'Cumbres Elite',
    desde: '2026-10-02',
  },
  {
    id: 'eq-06',
    tipo: 'lector',
    modelo: 'UHF LR-900',
    serie: 'LR9-0051',
    estado: 'reparacion',
    modalidad: null,
    fraccionamiento: null,
    desde: '2026-12-02',
  },
  {
    id: 'eq-07',
    tipo: 'centinela',
    modelo: 'Centinela S1',
    serie: 'CEN-S1-0007',
    estado: 'instalado',
    modalidad: 'renta',
    fraccionamiento: 'Cumbres Elite',
    desde: '2026-11-18',
  },
  {
    id: 'eq-08',
    tipo: 'controlador',
    modelo: 'IG-Pluma C2',
    serie: 'C2-24-00140',
    estado: 'almacen',
    modalidad: null,
    fraccionamiento: null,
    desde: '2026-11-30',
  },
  {
    id: 'eq-09',
    tipo: 'tablet',
    modelo: 'Galaxy Tab A9+',
    serie: 'R9TW30KM01C',
    estado: 'almacen',
    modalidad: null,
    fraccionamiento: null,
    desde: '2026-11-30',
  },
  {
    id: 'eq-10',
    tipo: 'centinela',
    modelo: 'Centinela S1',
    serie: 'CEN-S1-0003',
    estado: 'perdido',
    modalidad: 'renta',
    fraccionamiento: 'Altavista Residencial',
    desde: '2026-10-27',
  },
]
