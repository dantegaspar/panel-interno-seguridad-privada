import { createFileRoute } from '@tanstack/react-router'

import { PaginaSeccionPendiente } from '@/features/inicio/pages/pagina-seccion-pendiente'

export const Route = createFileRoute('/_privado/inventario')({
  staticData: { seccion: 'inventario' },
  component: () => <PaginaSeccionPendiente seccion="inventario" />,
})
