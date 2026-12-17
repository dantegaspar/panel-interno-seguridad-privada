/** El inicio del sistema interno: el tablero de operación. */
export const inicio = {
  titulo: 'Inicio',
  corte: 'Corte de las {{hora}}',
  ahora: {
    titulo: 'Estado ahora',
    sinGuardia: 'Casetas sin guardia',
    sinGuardiaDetalle_one: '{{count}} hueco en las próximas 24 h',
    sinGuardiaDetalle_other: '{{count}} huecos en las próximas 24 h',
    equipo: 'Equipo sin señal',
    equipoDetalle: '{{controladores}} controlador · {{tablets}} tablet sin sincronizar',
    asistencia: 'Guardias en turno',
    asistenciaDetalle: '{{retardos}} con retardo · {{faltas}} falta',
    vencido: 'Cobranza vencida',
    vencidoDetalle_one: '{{count}} cliente suspendido',
    vencidoDetalle_other: '{{count}} clientes suspendidos',
  },
  fraccionamientos: {
    titulo: 'Fraccionamientos ahora',
    soloProblemas: 'Solo con problemas',
    sinProblemas: 'Todos los fraccionamientos están en orden.',
    columnas: {
      fraccionamiento: 'Fraccionamiento',
      guardia: 'Guardia en turno',
      hueco: 'Próximo hueco',
      caseta: 'Controlador',
      tablet: 'Tablet',
      cobranza: 'Cobranza',
      atenciones: 'Atenciones',
    },
    sinGuardia: 'Sin guardia',
    sinServicio: 'Sin servicio aún',
    noAplica: '—',
    cubierto: 'Cubierto',
    hueco: '{{fecha}} · {{horario}}',
    caseta: {
      'en-linea': 'En línea',
      'sin-latido': 'Sin señal · {{minutos}} min',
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
    vacia: 'No hay pendientes para sus papeles.',
    severidad: {
      alta: 'Urgente',
      media: 'Hoy',
      baja: 'Cuando pueda',
    },
    responsable: 'Atiende: {{papel}}',
    desdeHora: 'Desde las {{hora}}',
    desdeFecha: 'Desde el {{fecha}}',
    tipos: {
      sinGuardia: {
        texto: 'La caseta no tiene guardia en el turno de {{horario}}.',
        accion: 'Cubrir turno',
      },
      sinLatido: {
        texto: 'El controlador de la pluma no envía señal desde hace {{minutos}} min.',
        accion: 'Revisar equipo',
      },
      hueco: {
        texto: 'Nadie está programado el {{fecha}} de {{horario}}.',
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
        texto: '{{guardia}} pidió una aclaración de su registro del {{fecha}}.',
        accion: 'Resolver',
      },
      atencion: {
        texto_one: '{{count}} residente no puede entrar a la app.',
        texto_other: '{{count}} residentes no pueden entrar a la app.',
        accion: 'Atender',
      },
    },
  },
  proximos: {
    titulo: 'Próximos 7 días',
    vacio: 'Nada vence en los próximos 7 días.',
    tipos: {
      hueco: 'Hueco de {{horario}}',
      cargo: 'Vence un cargo de {{monto}}',
      certificado: 'Vence el certificado del {{equipo}}',
      aclaracion: 'Vence el plazo para responder a {{guardia}}',
    },
  },
} as const
