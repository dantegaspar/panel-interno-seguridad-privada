import { createFileRoute } from '@tanstack/react-router'

import { PaginaSeccionPendiente } from '@/features/inicio/pages/pagina-seccion-pendiente'

export const Route = createFileRoute('/_privado/soporte')({
  staticData: { seccion: 'soporte' },
  component: () => <PaginaSeccionPendiente seccion="soporte" />,
})
