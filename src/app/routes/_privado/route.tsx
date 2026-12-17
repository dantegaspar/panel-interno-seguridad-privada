import { createFileRoute } from '@tanstack/react-router'

import { ShellEmpresa } from '@/app/shell/shell-empresa'

/** Ruta sin segmento en la URL: todo lo que vive debajo se dibuja dentro del shell. */
export const Route = createFileRoute('/_privado')({
  component: ShellEmpresa,
})
