import { createFileRoute } from '@tanstack/react-router'
import { zodValidator } from '@tanstack/zod-adapter'
import { z } from 'zod'

import { PaginaDefinirContrasena } from '@/features/inicio-sesion/pages/pagina-definir-contrasena'

/** El enlace del correo trae `token` y `correo`; sin ellos la pantalla avisa que el enlace no sirve. */
const busqueda = z.object({
  token: z.string().optional().catch(undefined),
  correo: z.string().optional().catch(undefined),
})

export const Route = createFileRoute('/definir-contrasena')({
  validateSearch: zodValidator(busqueda),
  component: PaginaDefinirContrasena,
})
