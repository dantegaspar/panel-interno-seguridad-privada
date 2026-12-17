/** La pantalla de inicio del sistema interno. */
export const inicio = {
  titulo: 'Inicio',
  saludo: 'Buen día, {{nombre}}',
  papeles: 'Sus papeles: {{papeles}}',
  cifras: {
    clientes: 'Clientes activos',
    fraccionamientos: 'Fraccionamientos',
    casetas: 'Casetas incompletas hoy',
    vencido: 'Saldo vencido',
  },
  detalle: {
    suspendidos_one: '{{count}} suspendido',
    suspendidos_other: '{{count}} suspendidos',
    sinSenal_one: '{{count}} con equipo sin señal',
    sinSenal_other: '{{count}} con equipo sin señal',
    huecos_one: '{{count}} hueco mañana',
    huecos_other: '{{count}} huecos mañana',
    cargos_one: '{{count}} cargo vencido',
    cargos_other: '{{count}} cargos vencidos',
  },
  pendientes: {
    titulo: 'Pendientes de hoy',
    descripcion: 'Lo que necesita atención, de lo más urgente a lo menos.',
    ver: 'Ver',
    retiro: '{{guardia}} fue retirado de {{fraccionamiento}} ({{motivo}}). Decida si lo reasigna.',
    sinSenal: 'El equipo de {{fraccionamiento}} no envía señal.',
    hueco: '{{caseta}} no tiene guardia el {{fecha}} de {{horario}}.',
    aclaracion: '{{guardia}} pidió una aclaración de su registro del {{fecha}}.',
    suspendido: '{{cliente}} está suspendido por falta de pago.',
    perdido: 'Un {{equipo}} de {{fraccionamiento}} se reportó perdido.',
  },
} as const
