import { createFileRoute } from '@tanstack/react-router'

import { PaginaJornada } from '@/features/jornada/pages/pagina-jornada'

export const Route = createFileRoute('/_privado/jornada')({
  staticData: { seccion: 'jornada' },
  component: PaginaJornada,
})
