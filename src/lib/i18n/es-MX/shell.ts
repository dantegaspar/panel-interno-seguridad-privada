/** Barra lateral, barra superior, capa de espera y pantallas de error del sistema interno. */
export const shell = {
  producto: 'Sistema interno',
  empresa: 'Islas Gower',
  saltarAlContenido: 'Saltar al contenido',
  lateral: {
    menuPrincipal: 'Menú principal',
    abrirMenu: 'Abrir el menú',
    cerrarMenu: 'Cerrar el menú',
    plegar: 'Plegar el menú',
    expandir: 'Expandir el menú',
  },
  atajos: {
    mac: '⌘{{tecla}}',
    otros: 'Ctrl+{{tecla}}',
  },
  barra: {
    etiqueta: 'Barra superior',
    conAtajo: '{{accion}} ({{atajo}})',
    plegarOExpandir: 'Plegar o expandir el menú',
    accesosRapidos: 'Accesos rápidos',
    grupos: {
      operacion: 'Operación',
      comercial: 'Clientes y cobranza',
      tecnico: 'Equipo y soporte',
    },
    accesos: {
      asignarGuardia: {
        titulo: 'Cubrir un hueco',
        descripcion: 'Asignar guardia a una caseta sin turno.',
      },
      resolverAclaraciones: {
        titulo: 'Resolver aclaraciones',
        descripcion: 'Revisar lo que los guardias piden corregir.',
      },
      nuevoCliente: {
        titulo: 'Nuevo cliente',
        descripcion: 'Registrar una administradora o junta vecinal.',
      },
      registrarPago: {
        titulo: 'Registrar pago',
        descripcion: 'Aplicar un pago y levantar la suspensión.',
      },
      equipoSinLatido: {
        titulo: 'Equipo sin señal',
        descripcion: 'Controladores y tablets que no reportan.',
      },
      buscarResidente: {
        titulo: 'Buscar residente',
        descripcion: 'Atender una llamada sobre una cuenta.',
      },
    },
    buscador: {
      abrir: 'Buscar',
      boton: 'Buscar…',
      titulo: 'Buscar en el sistema',
      descripcion: 'Escriba para ir a una sección, empezar una acción o cambiar una preferencia.',
      placeholder: 'Sección, acción o preferencia…',
      sinResultados: 'Nada coincide con esa búsqueda.',
      irA: 'Ir a',
      acciones: 'Acciones',
      preferencias: 'Preferencias',
    },
    avisos: {
      abrir: 'Avisos',
      abrirConCuenta_one: 'Avisos: {{count}} pendiente',
      abrirConCuenta_other: 'Avisos: {{count}} pendientes',
      titulo: 'Avisos',
      vacio: 'No hay avisos pendientes.',
      verTodo: 'Ver todo en Inicio',
      urgente: 'Urgente',
      lista: {
        sinLatido: {
          texto: 'El controlador de Bosques del Valle II no envía señal.',
          cuando: 'Hace 25 min',
        },
        hueco: {
          texto: 'La caseta norte de Altavista Residencial no tiene guardia mañana de 07:00 a 19:00.',
          cuando: 'Hace 1 h',
        },
        vencido: {
          texto: 'Gestión Residencial Altavista tiene 2 cargos vencidos.',
          cuando: 'Hoy',
        },
        aclaracion: {
          texto: 'Marco Antonio Ruiz pidió una aclaración de su registro del 15 de diciembre.',
          cuando: 'Ayer',
        },
        atencion: {
          texto: 'Un residente de Cumbres Elite no puede entrar a la app.',
          cuando: 'Ayer',
        },
      },
    },
    tema: {
      abrir: 'Cambiar el tema',
      titulo: 'Tema',
      opciones: {
        light: 'Claro',
        dark: 'Oscuro',
        system: 'Como el sistema',
      },
      usarClaro: 'Usar el tema claro',
      usarOscuro: 'Usar el tema oscuro',
      usarSistema: 'Usar el tema del sistema',
    },
    usuario: {
      abrir: 'Cuenta de {{nombre}}',
      atajos: 'Atajos de teclado',
      atajosDescripcion: 'Funcionan en cualquier pantalla del sistema.',
    },
  },
  usuario: {
    papeles: {
      direccion: 'Dirección',
      operacion: 'Operación',
      tecnico: 'Técnico',
      coordinacion: 'Coordinación de guardias',
      soporte: 'Soporte',
      cobranza: 'Cobranza',
    },
  },
  errorAplicacion: {
    falloAlSalir: 'No se pudo cerrar la sesión. Revise su conexión e inténtelo de nuevo.',
  },
  espera: {
    cerrandoSesion: 'Cerrando sesión…',
    noSeCompleto: 'No se pudo completar',
    sesionTerminada: 'Su sesión terminó. Pasando al inicio de sesión…',
    sesionTerminadaFallo: 'No se pudo pasar al inicio de sesión. Revise su conexión e inténtelo de nuevo.',
  },
  noEncontrado: {
    titulo: 'Esta página no existe',
    descripcion: 'Revise la dirección o regrese al inicio desde el menú.',
  },
  tituloAlerta: 'Alerta',
} as const
