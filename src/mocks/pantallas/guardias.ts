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
