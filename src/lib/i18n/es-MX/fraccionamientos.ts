/** Fraccionamientos de todos los clientes (historia 3). */
export const fraccionamientos = {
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
  equipo: { 'en-linea': 'En línea', 'sin-latido': 'Desconectado', 'sin-instalar': 'Sin instalar' },
  estado: { activo: 'Activo', suspendido: 'Solo consulta' },
  guardiasHoy: '{{presentes}} de {{programados}}',
  lista: 'Fraccionamientos',
} as const
