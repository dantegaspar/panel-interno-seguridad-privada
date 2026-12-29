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
    noSeGuardo: 'Maqueta: no se guardaron cambios.',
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
    placeholder: 'Seleccione una fecha',
    hoy: 'Hoy',
    quitar: 'Quitar fecha',
  },
  selectorHora: {
    placeholder: 'Seleccione una hora',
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
      descripcion: 'Solicite el permiso a un administrador.',
    },
    error: {
      titulo: 'No se pudo cargar la información',
      descripcion: 'Intente de nuevo en un momento. Si sigue igual, revise su conexión a internet.',
    },
    proximamente: {
      etiqueta: 'Próximamente',
    },
    datosDePrueba: {
      etiqueta: 'Datos de prueba',
      descripcion: 'Sección sin conexión al sistema: muestra datos de ejemplo.',
    },
    noEncontrado: {
      titulo: 'No se encontró',
      descripcion: 'Pudo haberse dado de baja o el enlace está incompleto.',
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
  campoHexadecimal: {
    faltan_one: 'Falta {{count}} carácter',
    faltan_other: 'Faltan {{count}} caracteres',
    completa: 'Completa',
  },
  cambiosSinGuardar: {
    titulo: 'Tiene cambios sin guardar',
    descripcion: 'Al salir de esta pantalla se perderán los cambios no guardados.',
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
      generica: 'Operación completada',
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
    motivoRequerido: 'Ingrese el motivo para continuar.',
    elegirMotivo: 'Seleccione el motivo',
    codigoDobleFactor: 'Código de verificación',
    codigoDobleFactorAyuda: '6 dígitos de su aplicación de autenticación',
    escribe: 'Ingrese',
    paraConfirmar: 'para confirmar',
  },
} as const
