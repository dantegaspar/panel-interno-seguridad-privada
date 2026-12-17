import { createFileRoute } from '@tanstack/react-router'

import { PaginaInicio } from '@/features/inicio/pages/pagina-inicio'

export const Route = createFileRoute('/_privado/')({
  staticData: { seccion: 'inicio' },
  component: PaginaInicio,
})
