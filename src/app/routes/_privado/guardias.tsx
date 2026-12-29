import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { z } from 'zod'

import { PaginaGuardias } from '@/features/guardias/pages/pagina-guardias'

const esquemaBusqueda = z.object({
  seccion: z.enum(['plantilla', 'retiros', 'cobertura']).optional().catch(undefined),
  estado: z.enum(['asignado', 'sin_asignar', 'dado_de_baja', 'baja_incompleta']).optional().catch(undefined),
  fraccionamientoId: z.string().optional().catch(undefined),
  numeroEmpleado: z.string().max(20).optional().catch(undefined),
  desde: z.string().optional().catch(undefined),
  pagina: z.coerce.number().int().min(1).optional().catch(undefined),
})

export const Route = createFileRoute('/_privado/guardias')({
  staticData: { seccion: 'guardias' },
  validateSearch: zodValidator(esquemaBusqueda),
  component: PaginaGuardias,
})
