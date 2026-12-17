/** Inicio de sesión y verificación en dos pasos. */
export const inicioSesion = {
  ingresar: {
    titulo: 'Iniciar sesión',
    descripcion: 'Use su correo de Islas Gower.',
    correo: 'Correo electrónico',
    contrasena: 'Contraseña',
    continuar: 'Continuar',
    sesionTerminada: {
      titulo: 'Sesión finalizada',
      detalle: 'Inicie sesión de nuevo para continuar. Los cambios no guardados se perdieron.',
    },
  },
  verificar: {
    titulo: 'Verificación en dos pasos',
    descripcion: 'Ingrese el código de 6 dígitos de su aplicación de autenticación.',
    codigo: 'Código',
    verificar: 'Verificar',
  },
  espera: {
    ingresando: 'Validando credenciales…',
    verificando: 'Verificando el código…',
  },
  validacion: {
    correo: 'Ingrese un correo electrónico válido',
    contrasena: 'Ingrese su contraseña',
    codigo: 'El código tiene 6 dígitos',
  },
} as const
