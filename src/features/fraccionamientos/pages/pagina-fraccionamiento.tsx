import { getRouteApi } from '@tanstack/react-router'

import { SeccionGuardias } from '../components/seccion-guardias'

const ruta = getRouteApi('/_privado/fraccionamientos_/$fraccionamientoId')

/** Página de un fraccionamiento. */
export function PaginaFraccionamiento() {
  const { fraccionamientoId } = ruta.useParams()
  return <SeccionGuardias fraccionamientoId={fraccionamientoId} />
}
