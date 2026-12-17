import { createFileRoute } from '@tanstack/react-router'

import { PaginaSeccionPendiente } from '@/features/inicio/pages/pagina-seccion-pendiente'

export const Route = createFileRoute('/_privado/cobranza')({
  staticData: { seccion: 'cobranza' },
  component: () => <PaginaSeccionPendiente seccion="cobranza" />,
})
