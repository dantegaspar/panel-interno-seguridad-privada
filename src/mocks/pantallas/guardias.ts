export type EstadoGuardia = 'asignado' | 'sin-asignar' | 'baja'

export interface GuardiaMaqueta {
  id: string
  numeroEmpleado: string
  nombre: string
  fraccionamientos: readonly string[]
  turnoHoy: string | null
  estado: EstadoGuardia
  /** Cuando la administración lo retiró de un fraccionamiento: el motivo que dio. */
  retiro?: { fraccionamiento: string; motivo: string }
}

export const GUARDIAS: readonly GuardiaMaqueta[] = [
  {
    id: 'gua-01',
    numeroEmpleado: 'IG-0142',
    nombre: 'José Luis Hernández',
    fraccionamientos: ['Bosques del Valle I'],
    turnoHoy: '07:00 – 19:00',
    estado: 'asignado',
  },
  {
    id: 'gua-08',
    numeroEmpleado: 'IG-0193',
    nombre: 'Óscar Treviño',
    fraccionamientos: ['Altavista Residencial'],
    turnoHoy: '07:00 – 19:00',
    estado: 'asignado',
  },
  {
    id: 'gua-02',
    numeroEmpleado: 'IG-0157',
    nombre: 'Ana Karen Villarreal',
    fraccionamientos: ['Bosques del Valle I'],
    turnoHoy: '19:00 – 07:00',
    estado: 'asignado',
  },
  {
    id: 'gua-03',
    numeroEmpleado: 'IG-0163',
    nombre: 'Marco Antonio Ruiz',
    fraccionamientos: ['Bosques del Valle II', 'Lomas de San Ángel'],
    turnoHoy: '07:00 – 19:00',
    estado: 'asignado',
  },
  {
    id: 'gua-04',
    numeroEmpleado: 'IG-0171',
    nombre: 'Daniela Cázares',
    fraccionamientos: ['Cumbres Elite'],
    turnoHoy: '07:00 – 15:00',
    estado: 'asignado',
  },
  {
    id: 'gua-05',
    numeroEmpleado: 'IG-0188',
    nombre: 'Héctor Montemayor',
    fraccionamientos: [],
    turnoHoy: null,
    estado: 'sin-asignar',
    retiro: { fraccionamiento: 'Altavista Residencial', motivo: 'Ausencias' },
  },
  {
    id: 'gua-06',
    numeroEmpleado: 'IG-0190',
    nombre: 'Claudia Benavides',
    fraccionamientos: ['Cumbres Elite'],
    turnoHoy: '15:00 – 23:00',
    estado: 'asignado',
  },
  {
    id: 'gua-07',
    numeroEmpleado: 'IG-0102',
    nombre: 'Ricardo Leal',
    fraccionamientos: [],
    turnoHoy: null,
    estado: 'baja',
  },
]

/** Casetas con un hueco en la cobertura de los próximos días. */
export interface HuecoCobertura {
  id: string
  caseta: string
  fecha: string
  horario: string
}

export const HUECOS_COBERTURA: readonly HuecoCobertura[] = [
  {
    id: 'hue-01',
    caseta: 'Bosques del Valle II · Caseta principal',
    fecha: '2026-12-18',
    horario: '19:00 – 07:00',
  },
  {
    id: 'hue-02',
    caseta: 'Altavista Residencial · Caseta norte',
    fecha: '2026-12-18',
    horario: '07:00 – 19:00',
  },
]
