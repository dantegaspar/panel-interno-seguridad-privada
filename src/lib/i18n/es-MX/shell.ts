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
      asignarGuardia: 'Asignar guardia',
      resolverAclaraciones: 'Resolver aclaraciones',
      nuevoCliente: 'Nuevo cliente',
      registrarPago: 'Registrar pago',
      equipoSinLatido: 'Equipo desconectado',
      buscarResidente: 'Buscar residente',
    },
    buscador: {
      abrir: 'Buscar',
      boton: 'Buscar…',
      titulo: 'Buscar en el sistema',
      descripcion: 'Ingrese para ir a una sección, empezar una acción o cambiar una preferencia.',
      placeholder: 'Sección, acción o preferencia…',
      sinResultados: 'Sin resultados para la búsqueda.',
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
      verTodo: 'Ver todos en Inicio',
      urgente: 'Urgente',
      lista: {
        sinLatido: {
          texto: 'Controlador de Bosques del Valle II desconectado.',
          cuando: 'Hace 25 min',
        },
        hueco: {
          texto: 'Caseta norte de Altavista Residencial sin guardia mañana de 07:00 a 19:00.',
          cuando: 'Hace 1 h',
        },
        vencido: {
          texto: 'Gestión Residencial Altavista tiene 2 cargos vencidos.',
          cuando: 'Hoy',
        },
        aclaracion: {
          texto: 'Marco Antonio Ruiz solicitó aclaración de su registro del 15 de diciembre.',
          cuando: 'Ayer',
        },
        atencion: {
          texto: 'Un residente de Cumbres Elite reporta falla de acceso a la aplicación.',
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
        system: 'Según el sistema',
      },
      usarClaro: 'Usar el tema claro',
      usarOscuro: 'Usar el tema oscuro',
      usarSistema: 'Usar el tema del sistema',
    },
    usuario: {
      abrir: 'Cuenta de {{nombre}}',
      atajos: 'Atajos de teclado',
    },
  },
  usuario: {
    papeles: {
      direccion: 'Dirección',
      operacion: 'Operación',
      tecnico: 'Técnico',
      coordinacion_guardias: 'Coordinación de guardias',
      soporte: 'Soporte',
      cobranza: 'Cobranza',
    },
  },
  errorAplicacion: {
    falloAlSalir: 'No se pudo cerrar la sesión. Verifique su conexión e intente de nuevo.',
  },
  espera: {
    cerrandoSesion: 'Cerrando sesión…',
    noSeCompleto: 'No se pudo completar',
    sesionTerminada: 'Sesión finalizada. Redirigiendo al inicio de sesión…',
    sesionTerminadaFallo:
      'No se pudo redirigir al inicio de sesión. Verifique su conexión e intente de nuevo.',
  },
  noEncontrado: {
    titulo: 'Esta página no existe',
    descripcion: 'Revise la dirección o regrese al inicio desde el menú.',
  },
  tituloAlerta: 'Alerta',
} as const
