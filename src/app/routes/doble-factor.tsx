import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'

import { PaginaAltaDobleFactor } from '@/features/inicio-sesion/pages/pagina-alta-doble-factor'
import { returnSearchSchema } from '@/utils/internal-path'

export const Route = createFileRoute('/doble-factor')({
  validateSearch: zodValidator(returnSearchSchema),
  component: PaginaAltaDobleFactor,
})
