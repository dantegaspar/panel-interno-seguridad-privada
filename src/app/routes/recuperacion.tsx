import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'

import { PaginaVerificarRecuperacion } from '@/features/inicio-sesion/pages/pagina-verificar-recuperacion'
import { returnSearchSchema } from '@/utils/internal-path'

export const Route = createFileRoute('/recuperacion')({
  validateSearch: zodValidator(returnSearchSchema),
  component: PaginaVerificarRecuperacion,
})
