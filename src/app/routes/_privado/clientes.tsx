import { createFileRoute } from '@tanstack/react-router'

import { PaginaClientes } from '@/features/clientes/pages/pagina-clientes'

export const Route = createFileRoute('/_privado/clientes')({
  staticData: { seccion: 'clientes' },
  component: PaginaClientes,
})
