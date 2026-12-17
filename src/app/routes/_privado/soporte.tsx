import { createFileRoute } from '@tanstack/react-router'

import { PaginaSoporte } from '@/features/soporte/pages/pagina-soporte'

export const Route = createFileRoute('/_privado/soporte')({
  staticData: { seccion: 'soporte' },
  component: PaginaSoporte,
})
