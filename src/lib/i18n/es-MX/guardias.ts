/** Plantilla de guardias de la empresa y su asignación (historia 7). */
export const guardias = {
  descripcion:
    'Islas Gower es el patrón de los guardias. Aquí se dan de alta, se asignan a fraccionamientos y se atienden los retiros que pide la administración.',
  nuevo: 'Nuevo guardia',
  cifras: {
    asignados: 'Asignados',
    sinAsignar: 'Sin asignar',
    huecos: 'Huecos de cobertura',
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
} as const
