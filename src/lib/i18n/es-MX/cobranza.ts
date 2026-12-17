/** Planes, cargos, pagos y suspensión (historia 10). */
export const cobranza = {
  descripcion:
    'Los pagos se registran a mano en esta versión. La suspensión por falta de pago deja el panel del cliente en consulta y nunca toca la caseta, las visitas ni el pánico.',
  registrarPago: 'Registrar pago',
  nuevoCargo: 'Nuevo cargo',
  planes: {
    titulo: 'Planes',
    ejemplo: 'Nombres y límites de ejemplo, por confirmar.',
    basico: 'Básico',
    plus: 'Plus',
    pro: 'Pro',
    empresarial: 'Empresarial',
    cubre: 'Cubre {{minimo}} fraccionamiento',
    cubreRango: 'Cubre de {{minimo}} a {{maximo}} fraccionamientos',
    cubreDesde: 'Desde {{minimo}} fraccionamientos',
    porMes: 'al mes',
    porFraccionamiento: 'por fraccionamiento al mes',
    clientes_one: '{{count}} cliente',
    clientes_other: '{{count}} clientes',
  },
  cifras: {
    porCobrar: 'Por cobrar este mes',
    vencido: 'Vencido',
    cobrado: 'Cobrado este mes',
  },
  columnas: {
    cliente: 'Cliente',
    concepto: 'Concepto',
    vence: 'Vence',
    monto: 'Monto',
    estado: 'Estado',
  },
  concepto: {
    cuota: 'Cuota del plan',
    renta: 'Renta de equipo',
    dano: 'Daño al equipo',
    mantenimiento: 'Mantenimiento',
    venta: 'Venta de equipo',
  },
  estado: { pagado: 'Pagado', pendiente: 'Pendiente', vencido: 'Vencido' },
  lista: 'Cargos',
} as const
