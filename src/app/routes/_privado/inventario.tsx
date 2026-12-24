import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { z } from 'zod'

import { PaginaInventario } from '@/features/inventario/pages/pagina-inventario'

const esquemaBusqueda = z.object({
  seccion: z.enum(['equipos', 'lotes', 'atencion', 'reportes']).optional().catch(undefined),
  pagina: z.coerce.number().int().min(1).optional().catch(undefined),
  tipo: z.string().optional().catch(undefined),
  estado: z.string().optional().catch(undefined),
  numeroSerie: z.string().optional().catch(undefined),
  fraccionamientoId: z.string().optional().catch(undefined),
  incluirVendidos: z.boolean().optional().catch(undefined),
})

export const Route = createFileRoute('/_privado/inventario')({
  staticData: { seccion: 'inventario' },
  validateSearch: zodValidator(esquemaBusqueda),
  component: PaginaInventario,
})
