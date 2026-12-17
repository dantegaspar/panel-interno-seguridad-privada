/** Inventario del equipo que la empresa vende, renta o presta (historias 5 y 6). */
export const inventario = {
  descripcion:
    'Cada aparato con su estado, su modalidad y dónde está. El historial de movimientos no se borra.',
  registrar: 'Registrar equipo',
  lote: 'Registrar lote de tags',
  cifras: {
    almacen: 'En almacén',
    instalado: 'Instalado',
    reparacion: 'En reparación',
    perdido: 'Perdido o robado',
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
} as const
