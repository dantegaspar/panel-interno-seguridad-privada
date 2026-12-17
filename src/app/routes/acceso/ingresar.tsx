import { createFileRoute, redirect } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { z } from 'zod'

import { PaginaIngresar } from '@/features/inicio-sesion/pages/pagina-ingresar'
import { sesionQueryOptions } from '@/entities/sesion/hooks/use-sesion'
import { returnSearchSchema } from '@/utils/internal-path'

export const Route = createFileRoute('/acceso/ingresar')({
  // `sesionTerminada` lo pone `redirectToLogin`: la persona llega aquí sin haber pedido salir.
  validateSearch: zodValidator(
    returnSearchSchema.extend({ sesionTerminada: z.boolean().optional().catch(undefined) }),
  ),
  beforeLoad: async ({ context }) => {
    const sesion = await context.queryClient.ensureQueryData(sesionQueryOptions)
    if (sesion) throw redirect({ to: '/' })
  },
  component: PaginaIngresar,
})
