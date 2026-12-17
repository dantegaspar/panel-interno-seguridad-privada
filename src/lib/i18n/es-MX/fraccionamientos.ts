/** Fraccionamientos de todos los clientes (historia 3). */
export const fraccionamientos = {
  descripcion:
    'Cada fraccionamiento pertenece a un cliente. El primer administrador lo da de alta Operación; los demás, la administración desde su panel.',
  nuevo: 'Nuevo fraccionamiento',
  cifras: {
    total: 'Fraccionamientos',
    sinLatido: 'Con equipo sin señal',
    sinGuardia: 'Casetas incompletas hoy',
    porInstalar: 'Por instalar',
  },
  columnas: {
    fraccionamiento: 'Fraccionamiento',
    administradores: 'Administradores',
    casetas: 'Casetas',
    equipo: 'Equipo de la caseta',
    guardias: 'Guardias hoy',
    estado: 'Estado',
  },
  equipo: { 'en-linea': 'En línea', 'sin-latido': 'Sin señal', 'sin-instalar': 'Sin instalar' },
  estado: { activo: 'Activo', suspendido: 'Solo consulta' },
  guardiasHoy: '{{presentes}} de {{programados}}',
  lista: 'Fraccionamientos',
} as const
