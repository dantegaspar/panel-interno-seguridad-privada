export type ResultadoAsistencia = 'a-tiempo' | 'retardo' | 'falta' | 'en-turno'

export interface AsistenciaMaqueta {
  id: string
  guardia: string
  caseta: string
  programado: string
  entrada: string | null
  salida: string | null
  /** Minutos tarde contra el turno programado. */
  retardo: number
  horas: number | null
  resultado: ResultadoAsistencia
}

export const ASISTENCIA_HOY: readonly AsistenciaMaqueta[] = [
  {
    id: 'asi-01',
    guardia: 'José Luis Hernández',
    caseta: 'Bosques del Valle I',
    programado: '07:00 – 19:00',
    entrada: '06:54',
    salida: null,
    retardo: 0,
    horas: null,
    resultado: 'en-turno',
  },
  {
    id: 'asi-07',
    guardia: 'Óscar Treviño',
    caseta: 'Altavista Residencial',
    programado: '07:00 – 19:00',
    entrada: '06:58',
    salida: null,
    retardo: 0,
    horas: null,
    resultado: 'en-turno',
  },
  {
    id: 'asi-02',
    guardia: 'Marco Antonio Ruiz',
    caseta: 'Bosques del Valle II',
    programado: '07:00 – 19:00',
    entrada: '07:20',
    salida: null,
    retardo: 20,
    horas: null,
    resultado: 'retardo',
  },
  {
    id: 'asi-03',
    guardia: 'Daniela Cázares',
    caseta: 'Cumbres Elite',
    programado: '07:00 – 15:00',
    entrada: '06:58',
    salida: '15:03',
    retardo: 0,
    horas: 8.1,
    resultado: 'a-tiempo',
  },
  {
    id: 'asi-04',
    guardia: 'Claudia Benavides',
    caseta: 'Cumbres Elite',
    programado: '15:00 – 23:00',
    entrada: '14:55',
    salida: null,
    retardo: 0,
    horas: null,
    resultado: 'en-turno',
  },
  {
    id: 'asi-05',
    guardia: 'Ana Karen Villarreal',
    caseta: 'Bosques del Valle I',
    programado: '19:00 – 07:00',
    entrada: null,
    salida: null,
    retardo: 0,
    horas: null,
    resultado: 'falta',
  },
]

export interface AclaracionMaqueta {
  id: string
  guardia: string
  fecha: string
  solicitud: string
  /** Días que le quedan al guardia para pedirla; la ley da 15 desde el registro. */
  diasRestantes: number
}

export const ACLARACIONES: readonly AclaracionMaqueta[] = [
  {
    id: 'acl-01',
    guardia: 'Marco Antonio Ruiz',
    fecha: '2026-12-15',
    solicitud: 'Marqué salida a las 19:05 pero la tablet no tenía red',
    diasRestantes: 13,
  },
  {
    id: 'acl-02',
    guardia: 'Daniela Cázares',
    fecha: '2026-12-11',
    solicitud: 'Falta mi descanso de 12:00 a 12:30',
    diasRestantes: 9,
  },
]

/** Horas por semana del límite legal del año en curso (48 en 2026, según la reforma). */
export const JORNADA_MAXIMA_SEMANAL = 48
