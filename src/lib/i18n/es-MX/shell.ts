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
    plegarConAtajo: 'Plegar el menú ({{atajo}})',
    expandirConAtajo: 'Expandir el menú ({{atajo}})',
    atajoMac: '⌘B',
    atajoOtros: 'Ctrl+B',
    cambiarATemaClaro: 'Cambiar al tema claro',
    cambiarATemaOscuro: 'Cambiar al tema oscuro',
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
