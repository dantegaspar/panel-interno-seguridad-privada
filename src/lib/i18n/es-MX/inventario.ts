/** Inventario del equipo que la empresa vende, renta o presta (historias 5 y 6). */
export const inventario = {
  descripcion:
    'Cada aparato con su estado, su modalidad y dónde está. El historial de movimientos no se borra.',
  registrar: 'Registrar equipo',
  lote: 'Registrar lote de tags',
  resumen: {
    instalado_one: '{{count}} instalado',
    instalado_other: '{{count}} instalados',
    almacen: '{{count}} en almacén',
    reparacion: '{{count}} en reparación',
    perdido_one: '{{count}} perdido o robado',
    perdido_other: '{{count}} perdidos o robados',
  },
  columnas: {
    equipo: 'Equipo',
    serie: 'Número de serie',
    estado: 'Estado',
    modalidad: 'Modalidad',
    ubicacion: 'Dónde está',
    desde: 'Desde',
  },
  tipo: {
    controlador: 'Controlador de pluma',
    lector: 'Lector de tags',
    tablet: 'Tablet de caseta',
    centinela: 'Centinela',
  },
  estado: {
    almacen: 'En almacén',
    asignado: 'Asignado',
    instalado: 'Instalado',
    reparacion: 'En reparación',
    vendido: 'Vendido',
    perdido: 'Perdido o robado',
  },
  modalidad: { venta: 'Venta', renta: 'Renta', prestamo: 'Préstamo' },
  enAlmacen: 'Almacén de Islas Gower',
  sinModalidad: '—',
  lista: 'Equipo',
  filtros: {
    boton: 'Filtrar',
    botonConCuenta: 'Filtrar ({{count}})',
    titulo: 'Filtrar equipo',
    estado: 'Estado',
    modalidad: 'Modalidad',
    limpiar: 'Quitar filtros',
  },
  menu: {
    historial: 'Ver movimientos',
    aReparacion: 'Enviar a reparación',
    enviado: '{{equipo}} enviado a reparación',
    perdido: 'Reportar perdido o robado',
  },
  perdido: {
    titulo: '¿Reportar {{equipo}} como perdido o robado?',
    queHace:
      'El aparato queda bloqueado: si alguien lo conecta, no podrá abrir la pluma ni ver datos del fraccionamiento.',
    queNoHace: 'El movimiento queda en el historial, que no se borra.',
    accion: 'Reportar',
    hecho: '{{equipo}} reportado como perdido',
  },
} as const
