import { createFileRoute } from '@tanstack/react-router'

import { PaginaGuardias } from '@/features/guardias/pages/pagina-guardias'

export const Route = createFileRoute('/_privado/guardias')({
  staticData: { seccion: 'guardias' },
  component: PaginaGuardias,
})
