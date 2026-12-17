import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'

import { PaginaVerificar } from '@/features/inicio-sesion/pages/pagina-verificar'
import { returnSearchSchema } from '@/utils/internal-path'

export const Route = createFileRoute('/acceso/verificar')({
  validateSearch: zodValidator(returnSearchSchema),
  component: PaginaVerificar,
})
