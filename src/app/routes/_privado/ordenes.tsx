import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { z } from 'zod'

import { PaginaOrdenes } from '@/features/ordenes/pages/pagina-ordenes'

const texto = z.string().optional().catch(undefined)
const esquemaBusqueda = z.object({
  pagina: z.coerce.number().int().min(1).optional().catch(undefined),
  fraccionamientoId: texto,
  tipo: texto,
  estado: texto,
})

export const Route = createFileRoute('/_privado/ordenes')({
  staticData: { seccion: 'ordenes' },
  validateSearch: zodValidator(esquemaBusqueda),
  component: PaginaOrdenes,
})
