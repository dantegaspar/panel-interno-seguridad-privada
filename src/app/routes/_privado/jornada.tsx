import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { z } from 'zod'

import { PaginaJornada } from '@/features/jornada/pages/pagina-jornada'

const texto = z.string().optional().catch(undefined)
const esquemaBusqueda = z.object({
  seccion: z.enum(['asistencia', 'aclaraciones', 'limites']).optional().catch(undefined),
  fraccionamientoId: texto,
  desde: texto,
  hasta: texto,
  pagina: z.coerce.number().int().min(1).optional().catch(undefined),
  anio: z.coerce.number().int().min(2000).max(2100).optional().catch(undefined),
})

export const Route = createFileRoute('/_privado/jornada')({
  staticData: { seccion: 'jornada' },
  validateSearch: zodValidator(esquemaBusqueda),
  component: PaginaJornada,
})
