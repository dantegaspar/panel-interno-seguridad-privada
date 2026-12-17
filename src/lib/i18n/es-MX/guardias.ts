/** Plantilla de guardias de la empresa y su asignación (historia 7). */
export const guardias = {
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
    titulo: 'Turnos sin guardia',
    asignar: 'Asignar',
  },
  lista: 'Plantilla',
  asignar: {
    titulo: 'Asignar guardia',
    descripcion: '{{caseta}} · {{fecha}}, {{horario}}',
    guardia: 'Guardia',
    elegir: 'Seleccione un guardia',
    disponible: '{{nombre}} · disponible',
    conTurno: '{{nombre}} · asignado al turno de {{turno}}',
    avisar: 'Notificar al guardia en la aplicación',
    guardar: 'Asignar',
    requerido: 'Seleccione un guardia.',
    hecho: '{{nombre}} asignado a {{caseta}}',
  },
  menu: {
    moverA: 'Asignar a fraccionamiento',
    movido: '{{nombre}} asignado a {{fraccionamiento}}',
    historial: 'Ver asistencias',
    darDeBaja: 'Dar de baja',
  },
  baja: {
    titulo: '¿Dar de baja a {{nombre}}?',
    queHace: 'Sale de los turnos y pierde el acceso a la tablet. Su historial se conserva.',
    accion: 'Dar de baja',
    hecho: '{{nombre}} dado de baja',
  },
} as const
