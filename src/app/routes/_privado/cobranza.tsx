import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { z } from 'zod'

import { PaginaCobranza } from '@/features/cobranza/pages/pagina-cobranza'

const esquemaBusqueda = z.object({
  seccion: z.enum(['catalogo', 'cargos']).optional().catch(undefined),
})

export const Route = createFileRoute('/_privado/cobranza')({
  staticData: { seccion: 'cobranza' },
  validateSearch: zodValidator(esquemaBusqueda),
  component: PaginaCobranza,
})
