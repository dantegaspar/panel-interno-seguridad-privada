/** Personal del sistema interno (solo Dirección). */
export const personal = {
  nuevo: 'Dar de alta',
  resumen: {
    total_one: '{{count}} persona vigente',
    total_other: '{{count}} personas vigentes',
  },
  columnas: {
    persona: 'Persona',
    papeles: 'Papeles',
    fechaAlta: 'Fecha de alta',
  },
  sinNombre: 'Sin nombre',
  sinCorreo: 'Sin correo',
  usted: 'Usted',
  lista: {
    vaciaTitulo: 'Sin personal registrado',
    vaciaDescripcion: 'Cuando se dé de alta a alguien, aparecerá en esta lista.',
  },
  menu: {
    cambiarPapeles: 'Cambiar papeles',
    darDeBaja: 'Dar de baja',
  },
  alta: {
    titulo: 'Dar de alta al personal',
    descripcion: 'La persona tendrá acceso al sistema interno con los papeles seleccionados.',
    nombre: 'Nombre completo',
    correo: 'Correo electrónico',
    telefono: 'Teléfono',
    telefonoAyuda: 'Ingrese 10 dígitos; se agrega +52 al guardar.',
    papeles: 'Papeles',
    papelesAyuda: 'Seleccione al menos uno.',
    enviar: 'Dar de alta',
    toastTitulo: 'Alta registrada: {{nombre}}',
    toastSinCorreoTitulo: 'Alta registrada, pero el correo no salió',
    toastEnlaceEnviado: 'Se envió un enlace de 24 horas a {{correo}} para definir su contraseña.',
    toastEnlaceNoEnviado:
      'La cuenta no tiene contraseña y el enlace para definirla no salió. Avise a {{correo}}.',
    toastAvisoEnviado:
      'La cuenta ya tiene contraseña. Se envió un aviso a {{correo}} con la dirección de acceso.',
    toastAvisoNoEnviado: 'La cuenta ya tiene contraseña, pero el aviso por correo no salió para {{correo}}.',
  },
  cambiarPapeles: {
    titulo: 'Cambiar papeles de {{nombre}}',
    descripcion: 'La selección reemplaza los papeles actuales y aplica desde la siguiente acción.',
    papeles: 'Papeles',
    enviar: 'Guardar papeles',
    toastTitulo: 'Papeles actualizados: {{nombre}}',
  },
  baja: {
    titulo: 'Dar de baja a {{nombre}}',
    aviso:
      'Se cerrarán de inmediato sus sesiones del sistema interno. Sus sesiones del panel y de la aplicación, así como sus papeles en fraccionamientos, no cambian.',
    enviar: 'Dar de baja',
    toastTitulo: 'Baja registrada: {{nombre}}',
  },
  codigo: {
    etiqueta: 'Código de su autenticador',
    ayuda: 'Seis dígitos de su aplicación de autenticación.',
  },
  validacion: {
    nombreRequerido: 'Ingrese el nombre.',
    correo: 'Ingrese un correo electrónico válido.',
    telefono: 'Ingrese exactamente 10 dígitos.',
    papelesRequeridos: 'Seleccione al menos un papel.',
    codigo: 'Ingrese los 6 dígitos de su aplicación de autenticación.',
  },
} as const
