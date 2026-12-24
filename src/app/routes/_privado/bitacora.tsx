import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { z } from 'zod'

import { PaginaBitacora } from '@/features/bitacora/pages/pagina-bitacora'

const texto = z.string().optional().catch(undefined)
const esquemaBusqueda = z.object({
  pagina: z.coerce.number().int().min(1).optional().catch(undefined),
  desde: texto,
  hasta: texto,
  fraccionamientoId: texto,
  personalId: texto,
  accion: texto,
})

export const Route = createFileRoute('/_privado/bitacora')({
  staticData: { seccion: 'bitacora' },
  validateSearch: zodValidator(esquemaBusqueda),
  component: PaginaBitacora,
})
