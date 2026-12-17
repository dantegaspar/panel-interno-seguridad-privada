import { createFileRoute } from '@tanstack/react-router'

import { PaginaFraccionamientos } from '@/features/fraccionamientos/pages/pagina-fraccionamientos'

export const Route = createFileRoute('/_privado/fraccionamientos')({
  staticData: { seccion: 'fraccionamientos' },
  component: PaginaFraccionamientos,
})
