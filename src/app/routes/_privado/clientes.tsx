import { createFileRoute } from '@tanstack/react-router'

import { PaginaSeccionPendiente } from '@/features/inicio/pages/pagina-seccion-pendiente'

export const Route = createFileRoute('/_privado/clientes')({
  staticData: { seccion: 'clientes' },
  component: () => <PaginaSeccionPendiente seccion="clientes" />,
})
