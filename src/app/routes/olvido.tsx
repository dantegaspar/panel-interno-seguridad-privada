import { createFileRoute } from '@tanstack/react-router'

import { PaginaOlvidoContrasena } from '@/features/inicio-sesion/pages/pagina-olvido-contrasena'

export const Route = createFileRoute('/olvido')({
  component: PaginaOlvidoContrasena,
})
