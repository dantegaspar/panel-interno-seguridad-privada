/** Soporte a residentes y administradores. */
export const soporte = {
  residente: {
    titulo: 'Consulta de cuenta de residente',
    fraccionamiento: 'Fraccionamiento',
    elegir: 'Seleccione un fraccionamiento',
    telefono: 'Teléfono',
    telefonoAyuda: 'Ingrese 10 dígitos; se agrega +52 al buscar.',
    motivoClave: 'Motivo',
    motivoPlaceholder: 'Seleccione un motivo',
    motivoTexto: 'Detalle del motivo',
    motivoTextoAyuda:
      'De 10 a 500 caracteres. No incluya el teléfono ni 10 dígitos seguidos; la administración del fraccionamiento puede leerlo.',
    buscar: 'Buscar cuenta',
    noEncontradoTitulo: 'No se encontró la cuenta',
    noEncontradoDescripcion:
      'No existe una cuenta de residente con ese teléfono en el fraccionamiento elegido.',
    resultadoTitulo: 'Cuenta encontrada',
    tipoEtiqueta: 'Tipo',
    vinculoEtiqueta: 'Vínculo',
    dispositivoEtiqueta: 'Dispositivo vinculado',
    sinDispositivo: 'Sin dispositivo vinculado',
    dispositivoDesde: 'Desde {{fecha}}',
    tipos: {
      residente: 'Residente',
      propietario: 'Propietario',
    },
    vinculos: {
      aprobado: 'Aprobado',
      pendiente: 'Pendiente',
      dado_de_baja: 'Dado de baja',
    },
    cerrarSesiones: 'Cerrar sesiones de las apps',
    cerrarSesionesNoPermitido:
      'El vínculo está dado de baja, por lo que no se pueden cerrar sesiones de las aplicaciones.',
    limpiar: 'Nueva consulta',
  },
  cerrarSesiones: {
    titulo: 'Cerrar sesiones de las apps',
    descripcion:
      'Se cierran las sesiones en las aplicaciones de esta cuenta para que la persona vuelva a entrar con su teléfono.',
    aviso:
      'No cierra sesiones del panel ni del sistema interno, y no modifica viviendas, permisos ni dispositivos vinculados.',
    motivoClave: 'Motivo',
    motivoTexto: 'Detalle del motivo',
    motivoTextoAyuda: 'De 10 a 500 caracteres. No incluya números de 10 dígitos; queda en la bitácora.',
    enviar: 'Cerrar sesiones',
    toastTitulo: 'Sesiones de las aplicaciones cerradas',
  },
  motivos: {
    perdio_su_telefono: 'Perdió su teléfono',
    a_pedido_del_cliente: 'A pedido del cliente',
    otro: 'Otro motivo',
  },
  administrador: {
    titulo: 'Atención a administradores',
    fraccionamiento: 'Fraccionamiento',
    elegirFraccionamiento: 'Seleccione un fraccionamiento',
    administrador: 'Administrador vigente',
    elegirAdministrador: 'Seleccione un administrador',
    sinAdministradores: 'Este fraccionamiento no tiene administradores vigentes.',
    sinNombre: 'Sin nombre',
    sinCorreo: 'Sin correo',
    dobleFactorActivo: 'Doble factor activo',
    dobleFactorSinActivar: 'Sin doble factor',
    dobleFactor: 'Restablecer doble factor',
    enlace: 'Reenviar enlace de contraseña',
  },
  dobleFactor: {
    titulo: 'Restablecer doble factor de {{nombre}}',
    descripcion:
      'Borra el doble factor de la cuenta y cierra sus sesiones del panel y del sistema interno. Las de las aplicaciones como residente o guardia siguen abiertas.',
    aviso: 'En su siguiente acceso tendrá que vincular de nuevo su aplicación de autenticación.',
    enviar: 'Restablecer doble factor',
    toastTitulo: 'Doble factor restablecido: {{nombre}}',
  },
  reenviarEnlace: {
    titulo: 'Reenviar enlace de contraseña a {{nombre}}',
    descripcion:
      'Envía por correo un enlace nuevo al panel. Vale 24 horas si aún no tiene contraseña y 1 hora si ya la tiene; el anterior deja de servir.',
    enviar: 'Reenviar enlace',
    toastEnviado: 'Enlace reenviado a {{nombre}}',
    toastEnviadoDetalle: 'El correo con el enlace nuevo salió correctamente.',
    toastNoEnviado: 'El correo con el enlace no salió',
    toastNoEnviadoDetalle:
      'El enlace anterior dejó de servir. Puede volver a solicitarlo después de un minuto.',
  },
  codigo: {
    etiqueta: 'Código de su autenticador',
    ayuda: 'Seis dígitos de su aplicación de autenticación.',
  },
  validacion: {
    fraccionamientoRequerido: 'Seleccione un fraccionamiento.',
    telefono: 'Ingrese exactamente 10 dígitos.',
    motivoClave: 'Seleccione un motivo.',
    motivoTextoMinimo: 'Ingrese al menos 10 caracteres.',
    motivoTextoMaximo: 'Ingrese como máximo 500 caracteres.',
    motivoSinTelefono: 'El motivo no puede incluir el teléfono ni números de 10 dígitos.',
    motivoSinDiezDigitos: 'El motivo no puede incluir números de 10 dígitos.',
    codigo: 'Ingrese los 6 dígitos de su aplicación de autenticación.',
  },
} as const
