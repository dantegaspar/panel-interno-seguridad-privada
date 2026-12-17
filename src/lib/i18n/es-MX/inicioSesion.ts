/** Inicio de sesión y verificación en dos pasos. */
export const inicioSesion = {
  ingresar: {
    titulo: 'Iniciar sesión',
    descripcion: 'Use su correo de Islas Gower.',
    correo: 'Correo electrónico',
    contrasena: 'Contraseña',
    continuar: 'Continuar',
    sesionTerminada: {
      titulo: 'Su sesión terminó',
      detalle: 'Inicie sesión de nuevo para continuar. Lo que no alcanzó a guardar no se conservó.',
    },
  },
  verificar: {
    titulo: 'Verificación en dos pasos',
    descripcion: 'Escriba el código de 6 dígitos de su aplicación de autenticación.',
    codigo: 'Código',
    verificar: 'Verificar',
  },
  espera: {
    ingresando: 'Revisando sus datos…',
    verificando: 'Verificando el código…',
  },
  validacion: {
    correo: 'Escriba un correo electrónico válido',
    contrasena: 'Escriba su contraseña',
    codigo: 'El código tiene 6 dígitos',
  },
} as const
