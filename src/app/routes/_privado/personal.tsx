import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { z } from 'zod'

import { PaginaPersonal } from '@/features/personal/pages/pagina-personal'

const esquemaBusqueda = z.object({
  pagina: z.coerce.number().int().min(1).optional().catch(undefined),
})

export const Route = createFileRoute('/_privado/personal')({
  staticData: { seccion: 'personal' },
  validateSearch: zodValidator(esquemaBusqueda),
  component: PaginaPersonal,
})
