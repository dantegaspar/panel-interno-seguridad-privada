/** Plantilla de guardias de la empresa y su asignación (historia 7). */
export const guardias = {
  descripcion:
    'Islas Gower es el patrón de los guardias. Aquí se dan de alta, se asignan a fraccionamientos y se atienden los retiros que pide la administración.',
  nuevo: 'Nuevo guardia',
  resumen: {
    asignados_one: '{{count}} asignado',
    asignados_other: '{{count}} asignados',
    sinAsignar_one: '{{count}} sin asignar',
    sinAsignar_other: '{{count}} sin asignar',
  },
  columnas: {
    guardia: 'Guardia',
    fraccionamientos: 'Fraccionamientos',
    turnoHoy: 'Turno de hoy',
    estado: 'Estado',
  },
  estado: { asignado: 'Asignado', 'sin-asignar': 'Sin asignar', baja: 'Dado de baja' },
  sinTurno: 'Sin turno',
  sinFraccionamiento: 'Ninguno',
  retiro: 'Retirado de {{fraccionamiento}}: {{motivo}}',
  cobertura: {
    titulo: 'Cobertura de los próximos días',
    descripcion: 'Turnos sin guardia programado. Asigne uno antes de que empiece el turno.',
    asignar: 'Asignar',
  },
  lista: 'Plantilla',
  asignar: {
    titulo: 'Asignar guardia',
    descripcion: '{{caseta}} · {{fecha}}, {{horario}}',
    guardia: 'Guardia',
    elegir: 'Elija un guardia',
    disponible: '{{nombre}} · libre',
    conTurno: '{{nombre}} · ya tiene turno de {{turno}}',
    avisar: 'Avisar al guardia por la app',
    guardar: 'Asignar',
    requerido: 'Elija quién cubre el turno.',
    hecho: '{{nombre}} cubre {{caseta}}',
  },
  menu: {
    moverA: 'Asignar a fraccionamiento',
    movido: '{{nombre}} asignado a {{fraccionamiento}}',
    historial: 'Ver asistencias',
    darDeBaja: 'Dar de baja',
  },
  baja: {
    titulo: '¿Dar de baja a {{nombre}}?',
    queHace: 'Deja de aparecer en los turnos y pierde el acceso a la tablet de caseta.',
    queNoHace: 'Su historial de asistencias se conserva.',
    accion: 'Dar de baja',
    hecho: '{{nombre}} dado de baja',
  },
} as const
