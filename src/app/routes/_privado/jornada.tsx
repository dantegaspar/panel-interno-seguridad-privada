import { createFileRoute } from '@tanstack/react-router'

import { PaginaSeccionPendiente } from '@/features/inicio/pages/pagina-seccion-pendiente'

export const Route = createFileRoute('/_privado/jornada')({
  staticData: { seccion: 'jornada' },
  component: () => <PaginaSeccionPendiente seccion="jornada" />,
})
