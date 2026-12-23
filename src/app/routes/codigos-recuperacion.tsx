import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'

import { PaginaCodigosRecuperacion } from '@/features/inicio-sesion/pages/pagina-codigos-recuperacion'
import { returnSearchSchema } from '@/utils/internal-path'

export const Route = createFileRoute('/codigos-recuperacion')({
  validateSearch: zodValidator(returnSearchSchema),
  component: PaginaCodigosRecuperacion,
})
