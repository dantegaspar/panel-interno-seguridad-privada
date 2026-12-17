import { createFileRoute } from '@tanstack/react-router'

import { PaginaInventario } from '@/features/inventario/pages/pagina-inventario'

export const Route = createFileRoute('/_privado/inventario')({
  staticData: { seccion: 'inventario' },
  component: PaginaInventario,
})
