import { createFileRoute } from '@tanstack/react-router'

import { PaginaCobranza } from '@/features/cobranza/pages/pagina-cobranza'

export const Route = createFileRoute('/_privado/cobranza')({
  staticData: { seccion: 'cobranza' },
  component: PaginaCobranza,
})
