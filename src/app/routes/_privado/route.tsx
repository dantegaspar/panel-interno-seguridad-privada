import { createFileRoute, redirect } from '@tanstack/react-router'

import { ShellEmpresa } from '@/app/shell/shell-empresa'
import { sesionQueryOptions } from '@/entities/sesion/hooks/use-sesion'
import { returnSearchFor } from '@/utils/internal-path'

/**
 * Ruta sin segmento en la URL: todo lo que vive debajo exige sesión y se dibuja dentro del shell. Sin sesión, al
 * inicio de sesión; al entrar, de regreso a donde iba.
 */
export const Route = createFileRoute('/_privado')({
  beforeLoad: async ({ context, location }) => {
    const sesion = await context.queryClient.ensureQueryData(sesionQueryOptions)
    if (!sesion) throw redirect({ to: '/ingresar', search: returnSearchFor(location.href) })
  },
  component: ShellEmpresa,
})
