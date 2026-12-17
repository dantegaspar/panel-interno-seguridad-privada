/**
 * Textos de los componentes compartidos (`src/components/patterns`): estados, tabla, paginación,
 * confirmación, detalle.
 */
export const patrones = {
  cerrar: 'Cerrar',
  migas: 'Ruta de navegación',
  masNiveles: 'Más niveles',
  listado: {
    buscar: 'Buscar',
    sinResultados: 'No hay resultados con esa búsqueda',
    acciones: 'Acciones',
    accionesDe: 'Acciones de {{nombre}}',
    verDetalleDe: 'Ver detalle de {{nombre}}',
  },
  maqueta: {
    noSeGuardo: 'Es una maqueta: no se guardó nada.',
  },
  detalle: {
    cerrar: 'Cerrar detalle',
  },
  copiar: {
    copiar: 'Copiar {{que}}',
    copiado: 'Copiado',
    error: 'No se pudo copiar al portapapeles',
  },
  filtros: {
    buscar: 'Buscar…',
    todos: 'Todos',
    limpiar: 'Limpiar filtros',
  },
  // Patrones compartidos entre funcionalidades.
  cuentaRegresiva: {
    vencida: 'Vencida',
    venceEn: 'Vence en {{tiempo}}',
  },
  dias: {
    lunes: { letra: 'L', nombre: 'lunes' },
    martes: { letra: 'M', nombre: 'martes' },
    miercoles: { letra: 'X', nombre: 'miércoles' },
    jueves: { letra: 'J', nombre: 'jueves' },
    viernes: { letra: 'V', nombre: 'viernes' },
    sabado: { letra: 'S', nombre: 'sábado' },
    domingo: { letra: 'D', nombre: 'domingo' },
  },
  horario: {
    dias: 'Días: {{dias}}',
    sinDias: 'Sin días',
  },
  selectorFecha: {
    placeholder: 'Elija una fecha',
    hoy: 'Hoy',
    quitar: 'Quitar fecha',
  },
  selectorHora: {
    placeholder: 'Elija una hora',
    horas: 'Horas',
    minutos: 'Minutos',
  },
  rangoFechas: {
    etiqueta: 'Rango de fechas',
    rango: '{{desde}} al {{hasta}}',
    hoy: 'Hoy',
    ultimos7Dias: 'Últimos 7 días',
    ultimos30Dias: 'Últimos 30 días',
  },
  estados: {
    cargando: 'Cargando…',
    sinPermiso: {
      titulo: 'No tiene permiso para ver esta sección',
      descripcion: 'Pida a otro administrador del fraccionamiento que le asigne el permiso.',
    },
    error: {
      titulo: 'No se pudo cargar la información',
      descripcion: 'Inténtelo de nuevo en un momento. Si sigue igual, revise su conexión a internet.',
    },
    proximamente: {
      etiqueta: 'Próximamente',
    },
    datosDePrueba: {
      etiqueta: 'Datos de prueba',
      descripcion: 'Esta sección todavía no está conectada: lo que ve son datos de ejemplo.',
    },
    noEncontrado: {
      titulo: 'No se encontró',
      descripcion: 'Puede que se haya dado de baja o que el enlace esté incompleto.',
    },
  },
  tabla: {
    detalles: 'Detalles',
    mostrarDetalles: 'Mostrar detalles',
    ocultarDetalles: 'Ocultar detalles',
    verDetalles: 'Ver detalles',
    masDetalles: 'Más detalles',
    menosDetalles: 'Menos detalles',
  },
  paginacion: {
    etiqueta: 'Paginación',
    anterior: 'Página anterior',
    siguiente: 'Página siguiente',
    rango: '{{desde}}–{{hasta}} de {{total}}',
    pagina: '{{pagina}} / {{total}}',
  },
  formulario: {
    revisaCampos: 'Revise estos campos:',
  },
  cambiosSinGuardar: {
    titulo: 'Tiene cambios sin guardar',
    descripcion: 'Si sale de esta pantalla, los cambios que no ha guardado se perderán.',
    seguir: 'Seguir editando',
    descartar: 'Descartar cambios',
  },
  operacion: {
    cargando: {
      crear: 'Creando…',
      guardar: 'Guardando…',
      baja: 'Dando de baja…',
      eliminar: 'Eliminando…',
      revocar: 'Revocando…',
      quitar: 'Quitando de la lista…',
      decidir: 'Registrando la decisión…',
      atender: 'Marcando como atendida…',
      cerrar: 'Cerrando la alerta…',
      enviar: 'Enviando…',
      restablecer: 'Restableciendo…',
      generar: 'Generando…',
      activar: 'Activando…',
      generica: 'Procesando…',
    },
    exito: {
      crear: 'Creado',
      guardar: 'Guardado',
      baja: 'Baja registrada',
      eliminar: 'Eliminado',
      revocar: 'Revocado',
      quitar: 'Quitado de la lista',
      decidir: 'Decisión registrada',
      atender: 'Alerta atendida',
      cerrar: 'Alerta cerrada',
      enviar: 'Enviado',
      restablecer: 'Restablecido',
      generar: 'Generado',
      activar: 'Activado',
      generica: 'Listo',
    },
    error: {
      titulo: 'No se pudo completar la operación',
      cerrar: 'Cerrar',
    },
  },
  maestroDetalle: {
    redimensionar: 'Ajustar el ancho del detalle',
  },
  combobox: {
    buscar: 'Buscar…',
    sinResultados: 'Sin resultados',
  },
  menuFila: {
    verDetalle: 'Ver detalle',
    mostrarDetalles: 'Mostrar detalles',
    ocultarDetalles: 'Ocultar detalles',
    copiar: 'Copiar',
    copiado: 'Copiado al portapapeles',
  },
  confirmacion: {
    motivo: 'Motivo (obligatorio)',
    motivoAyuda: 'Describa por qué se realiza esta acción',
    motivoRequerido: 'Escriba el motivo para continuar.',
    elegirMotivo: 'Elija el motivo',
    codigoDobleFactor: 'Código de verificación',
    codigoDobleFactorAyuda: '6 dígitos de su aplicación de autenticación',
    escribe: 'Escriba',
    paraConfirmar: 'para confirmar',
  },
} as const
