/** Soporte a administradores y residentes (historia 4). */
export const soporte = {
  residente: {
    titulo: 'Consulta de cuenta de residente',
    fraccionamiento: 'Fraccionamiento',
    elegir: 'Seleccione un fraccionamiento',
    telefono: 'Teléfono',
    motivo: 'Motivo de la consulta',
    buscar: 'Buscar cuenta',
  },
  administrador: {
    titulo: 'Atención a administradores',
    dobleFactor: 'Restablecer doble factor',
    enlace: 'Reenviar enlace',
    menuEtiqueta: 'Elegir administrador para {{accion}}',
  },
  confirmar: {
    dobleFactorTitulo: '¿Restablecer el doble factor de {{nombre}}?',
    dobleFactorQueHace: 'Tendrá que vincular su aplicación de autenticación de nuevo.',
    dobleFactorAccion: 'Restablecer',
    dobleFactorHecho: 'Doble factor restablecido: {{nombre}}',
    enlaceTitulo: '¿Reenviar el enlace de contraseña a {{nombre}}?',
    enlaceQueHace: 'El enlace vence en 24 h; el anterior deja de servir.',
    enlaceAccion: 'Reenviar',
    enlaceHecho: 'Enlace reenviado a {{nombre}}',
  },
  buscado: 'Cuenta consultada',
  columnas: {
    cuando: 'Cuándo',
    atencion: 'Atención',
    persona: 'Persona',
    motivo: 'Motivo',
  },
  tipo: {
    'doble-factor': 'Doble factor restablecido',
    'enlace-contrasena': 'Enlace de contraseña reenviado',
    'consulta-residente': 'Consulta de cuenta de residente',
    'cierre-sesiones': 'Sesiones de residente cerradas',
  },
  lista: 'Atenciones recientes',
} as const
