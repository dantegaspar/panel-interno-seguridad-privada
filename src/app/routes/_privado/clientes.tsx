import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { z } from 'zod'

import { PaginaClientes } from '@/features/clientes/pages/pagina-clientes'

const esquemaBusqueda = z.object({
  pagina: z.coerce.number().int().min(1).optional().catch(undefined),
})

export const Route = createFileRoute('/_privado/clientes')({
  staticData: { seccion: 'clientes' },
  validateSearch: zodValidator(esquemaBusqueda),
  component: PaginaClientes,
})
