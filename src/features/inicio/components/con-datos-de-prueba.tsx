import type { ReactNode } from 'react'

import { MarcaDatosDePrueba } from '@/components/patterns/datos-de-prueba'

/**
 * Un título o una etiqueta de Inicio cuyo contenido todavía sale de los datos de prueba (`src/mocks/pantallas`):
 * lleva el matraz al lado. Al conectar su bloque con el API, se quita.
 */
export function ConDatosDePrueba({ children }: { children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      {children}
      <MarcaDatosDePrueba />
    </span>
  )
}
