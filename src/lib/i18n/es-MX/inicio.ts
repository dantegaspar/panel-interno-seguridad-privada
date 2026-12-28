/** El inicio del sistema interno: el tablero de operación. */
export const inicio = {
  titulo: 'Inicio',
  ahora: {
    titulo: 'Estado ahora',
    sinGuardia: 'Casetas sin guardia',
    sinGuardiaDetalle_one: '{{count}} turno sin cobertura en 24 h',
    sinGuardiaDetalle_other: '{{count}} turnos sin cobertura en 24 h',
    equipo: 'Equipo desconectado',
    equipoDetalle: 'Controladores sin latido: {{controladores}} · tablets sin sincronizar: {{tablets}}',
    equipoError: 'No se pudo consultar el estado del equipo.',
    cargando: 'Consultando…',
    asistencia: 'Guardias en turno',
    asistenciaDetalle: '{{retardos}} con retardo · {{faltas}} falta',
    vencido: 'Cobranza vencida',
    vencidoDetalle_one: '{{count}} cliente suspendido',
    vencidoDetalle_other: '{{count}} clientes suspendidos',
  },
  fraccionamientos: {
    titulo: 'Estado de fraccionamientos',
    soloProblemas: 'Solo con incidencias',
    sinProblemas: 'Sin incidencias en los fraccionamientos.',
    columnas: {
      fraccionamiento: 'Fraccionamiento',
      guardia: 'Guardia',
      hueco: 'Sin cobertura',
      caseta: 'Controlador',
      tablet: 'Tablet',
      cobranza: 'Cobranza',
      atenciones: 'Atenciones',
    },
    sinGuardia: 'Sin guardia',
    sinServicio: 'Sin servicio',
    noAplica: '—',
    cubierto: 'Cubierto',
    hueco: '{{fecha}} · {{horario}}',
    caseta: {
      'en-linea': 'En línea',
      'sin-latido': 'Desconectado',
      'por-instalar': 'Por instalar',
    },
    tablet: {
      sincronizada: 'Sincronizada',
      'sin-sincronizar': 'Sin sincronizar',
      'por-instalar': 'Por instalar',
    },
    cobranza: {
      'al-corriente': 'Al corriente',
      vencido: 'Vencido',
      suspendido: 'Suspendido',
    },
  },
  cola: {
    titulo: 'Cola de atención',
    vacia: 'Sin pendientes para sus funciones.',
    severidad: {
      alta: 'Prioridad alta',
      media: 'Prioridad media',
      baja: 'Prioridad baja',
    },
    responsable: 'Responsable: {{papel}}',
    desdeHora: 'Desde las {{hora}}',
    desdeFecha: 'Desde el {{fecha}}',
    tipos: {
      sinGuardia: {
        texto: 'Caseta sin guardia en el turno de {{horario}}.',
        accion: 'Asignar guardia',
      },
      sinLatido: {
        texto: 'Controlador de pluma desconectado desde hace {{minutos}} min.',
        accion: 'Revisar equipo',
      },
      hueco: {
        texto: 'Turno sin guardia asignado: {{fecha}}, {{horario}}.',
        accion: 'Asignar guardia',
      },
      vencido: {
        texto: '{{cargos}} cargos vencidos por {{monto}}.',
        accion: 'Registrar pago',
      },
      retiro: {
        texto: 'La administración retiró a {{guardia}} por {{motivo}}.',
        accion: 'Reasignar',
      },
      aclaracion: {
        texto: '{{guardia}} solicitó aclaración de su registro del {{fecha}}.',
        accion: 'Resolver',
      },
      atencion: {
        texto_one: '{{count}} residente reporta falla de acceso a la aplicación.',
        texto_other: '{{count}} residentes reportan falla de acceso a la aplicación.',
        accion: 'Atender',
      },
    },
  },
  proximos: {
    titulo: 'Próximos 7 días',
    vacio: 'Sin vencimientos en los próximos 7 días.',
    tipos: {
      hueco: 'Turno sin cobertura de {{horario}}',
      cargo: 'Vence un cargo de {{monto}}',
      certificado: 'Vence el certificado del {{equipo}}',
      aclaracion: 'Vence el plazo de respuesta a {{guardia}}',
    },
  },
} as const
