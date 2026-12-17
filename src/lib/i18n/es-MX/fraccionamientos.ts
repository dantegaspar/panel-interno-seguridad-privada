/** Fraccionamientos de todos los clientes (historia 3). */
export const fraccionamientos = {
  descripcion:
    'Cada fraccionamiento pertenece a un cliente. El primer administrador lo da de alta Operación; los demás, la administración desde su panel.',
  nuevo: 'Nuevo fraccionamiento',
  resumen: {
    total_one: '{{count}} fraccionamiento',
    total_other: '{{count}} fraccionamientos',
    sinLatido: '{{count}} con equipo sin señal',
    incompletas_one: '{{count}} con caseta incompleta hoy',
    incompletas_other: '{{count}} con casetas incompletas hoy',
    porInstalar: '{{count}} por instalar',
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
