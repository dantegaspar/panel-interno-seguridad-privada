/** Registro de jornada conforme a la LFT (historia 8 y FR-070 a FR-078). */
export const jornada = {
  descripcion:
    'Entradas, salidas y descansos que marcan los guardias en la tablet, comparados con su turno. Las marcaciones no se borran: una corrección es un registro nuevo.',
  exportar: 'Exportar registro',
  cifras: {
    enTurno: 'En turno ahora',
    retardos: 'Retardos hoy',
    faltas: 'Faltas hoy',
    aclaraciones: 'Aclaraciones por resolver',
  },
  limite: 'Jornada máxima: {{horas}} h por semana',
  columnas: {
    guardia: 'Guardia',
    programado: 'Turno programado',
    entrada: 'Entrada',
    salida: 'Salida',
    horas: 'Horas',
    resultado: 'Resultado',
  },
  resultado: {
    'a-tiempo': 'A tiempo',
    retardo: 'Retardo de {{minutos}} min',
    falta: 'Falta',
    'en-turno': 'En turno',
  },
  sinMarca: '—',
  horas: '{{horas}} h',
  lista: 'Asistencia de hoy',
  aclaraciones: {
    titulo: 'Aclaraciones de los guardias',
    descripcion: 'El guardia tiene 15 días desde el registro para pedirlas; Coordinación las resuelve.',
    quedan: 'Le quedan {{dias}} días',
    resolver: 'Resolver',
  },
} as const
