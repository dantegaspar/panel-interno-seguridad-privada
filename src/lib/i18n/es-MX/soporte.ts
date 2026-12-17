/** Soporte a administradores y residentes (historia 4). */
export const soporte = {
  descripcion:
    'Todo lo que hace Soporte queda en la bitácora del personal y la administración del fraccionamiento lo puede consultar.',
  residente: {
    titulo: 'Buscar la cuenta de un residente',
    descripcion: 'Solo muestra el estado de la cuenta y del dispositivo, nunca su vivienda ni su bitácora.',
    fraccionamiento: 'Fraccionamiento',
    elegir: 'Elija un fraccionamiento',
    telefono: 'Teléfono',
    motivo: 'Motivo de la consulta',
    motivoAyuda: 'Obligatorio. La administración lo verá en su bitácora.',
    buscar: 'Buscar cuenta',
  },
  administrador: {
    titulo: 'Atender a un administrador',
    descripcion: 'Restablecer su doble factor o reenviarle el enlace para definir su contraseña.',
    dobleFactor: 'Restablecer doble factor',
    enlace: 'Reenviar enlace',
    menuEtiqueta: 'Elegir administrador para {{accion}}',
  },
  confirmar: {
    dobleFactorTitulo: '¿Restablecer el doble factor de {{nombre}}?',
    dobleFactorQueHace:
      'Su aplicación de autenticación deja de servir. Al entrar de nuevo tendrá que vincular una nueva.',
    dobleFactorAccion: 'Restablecer',
    dobleFactorHecho: 'Doble factor restablecido: {{nombre}}',
    enlaceTitulo: '¿Reenviar el enlace de contraseña a {{nombre}}?',
    enlaceQueHace:
      'Le llega un correo con un enlace que vence en 24 horas. El enlace anterior deja de servir.',
    enlaceAccion: 'Reenviar',
    enlaceHecho: 'Enlace reenviado a {{nombre}}',
    bitacora: 'Queda en la bitácora del personal y del fraccionamiento.',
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
