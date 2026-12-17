/** Clientes y contratos (historia 2). */
export const clientes = {
  descripcion:
    'Empresas administradoras y juntas vecinales que contratan el servicio, con su plan y su saldo.',
  nuevo: 'Nuevo cliente',
  cifras: {
    activos: 'Clientes activos',
    fraccionamientos: 'Fraccionamientos cubiertos',
    suspendidos: 'Suspendidos por falta de pago',
    porCobrar: 'Saldo por cobrar',
  },
  columnas: {
    cliente: 'Cliente',
    tipo: 'Tipo',
    plan: 'Plan',
    fraccionamientos: 'Fraccionamientos',
    contacto: 'Contacto',
    saldo: 'Saldo',
    estado: 'Estado',
  },
  tipo: { administradora: 'Empresa administradora', junta: 'Junta vecinal' },
  estado: { activo: 'Activo', suspendido: 'Suspendido', baja: 'Dado de baja' },
  cupo: '{{usados}} de {{maximo}}',
  cupoSinMaximo: '{{usados}}',
  lista: 'Clientes',
} as const
