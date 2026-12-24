import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { z } from 'zod'

import { PaginaFraccionamiento } from '@/features/fraccionamientos/pages/pagina-fraccionamiento'

const esquemaBusqueda = z.object({
  seccion: z.enum(['datos', 'instalacion', 'equipo', 'guardias']).optional().catch(undefined),
  pagina: z.coerce.number().int().min(1).optional().catch(undefined),
})

export const Route = createFileRoute('/_privado/fraccionamientos_/$fraccionamientoId')({
  staticData: { seccion: 'fraccionamientos' },
  validateSearch: zodValidator(esquemaBusqueda),
  component: PaginaFraccionamiento,
})
