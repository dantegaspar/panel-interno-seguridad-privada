import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { z } from 'zod'

import { PaginaFraccionamientos } from '@/features/fraccionamientos/pages/pagina-fraccionamientos'

const esquemaBusqueda = z.object({
  pagina: z.coerce.number().int().min(1).optional().catch(undefined),
})

export const Route = createFileRoute('/_privado/fraccionamientos')({
  staticData: { seccion: 'fraccionamientos' },
  validateSearch: zodValidator(esquemaBusqueda),
  component: PaginaFraccionamientos,
})
