import { apiClient } from '@/lib/api/client'

import {
  esquemaListaPaquetes,
  esquemaListaPlanes,
  esquemaPaqueteCatalogo,
  esquemaPlanCatalogo,
  pesosACentavos,
  type DatosAltaPaquete,
  type DatosAltaPlan,
  type DatosCambiarPrecio,
  type PaqueteCatalogo,
  type PlanCatalogo,
} from '../types'

/** Lista los planes del catálogo con su precio vigente hoy. */
export async function listarPlanes(signal?: AbortSignal): Promise<PlanCatalogo[]> {
  const respuesta = await apiClient.GET('/empresa/planes', { signal })
  return esquemaListaPlanes.parse(respuesta)
}

/** Da de alta un plan en el catálogo con su precio inicial vigente desde hoy. */
export async function darDeAltaPlan(datos: DatosAltaPlan): Promise<PlanCatalogo> {
  const maximoTexto = datos.maximoFraccionamientos.trim()
  const precioEnCentavos = pesosACentavos(datos.precio)
  if (precioEnCentavos === null) throw new Error('Precio inválido')

  const respuesta = await apiClient.POST('/empresa/planes', {
    body: {
      codigo: datos.codigo,
      nombre: datos.nombre.trim(),
      minimoFraccionamientos: Number(datos.minimoFraccionamientos.trim()),
      ...(maximoTexto !== '' ? { maximoFraccionamientos: Number(maximoTexto) } : {}),
      precioEnCentavos,
      incluyeGuardias: datos.incluyeGuardias,
    },
  })
  return esquemaPlanCatalogo.parse(respuesta)
}

/** Cambia el precio vigente de un plan a partir de hoy. */
export async function cambiarPrecioPlan(planId: string, datos: DatosCambiarPrecio): Promise<PlanCatalogo> {
  const precioEnCentavos = pesosACentavos(datos.precio)
  if (precioEnCentavos === null) throw new Error('Precio inválido')

  const respuesta = await apiClient.PATCH('/empresa/planes/{planId}', {
    params: { path: { planId } },
    body: {
      codigo: datos.codigo,
      precioEnCentavos,
    },
  })
  return esquemaPlanCatalogo.parse(respuesta)
}

/** Lista los paquetes del catálogo con su precio vigente hoy. */
export async function listarPaquetes(signal?: AbortSignal): Promise<PaqueteCatalogo[]> {
  const respuesta = await apiClient.GET('/empresa/paquetes', { signal })
  return esquemaListaPaquetes.parse(respuesta)
}

/** Da de alta un paquete en el catálogo con su precio inicial vigente desde hoy. */
export async function darDeAltaPaquete(datos: DatosAltaPaquete): Promise<PaqueteCatalogo> {
  const precioEnCentavos = pesosACentavos(datos.precio)
  if (precioEnCentavos === null) throw new Error('Precio inválido')

  const respuesta = await apiClient.POST('/empresa/paquetes', {
    body: {
      codigo: datos.codigo,
      nombre: datos.nombre.trim(),
      precioEnCentavos,
    },
  })
  return esquemaPaqueteCatalogo.parse(respuesta)
}

/** Cambia el precio vigente de un paquete a partir de hoy. */
export async function cambiarPrecioPaquete(
  paqueteId: string,
  datos: DatosCambiarPrecio,
): Promise<PaqueteCatalogo> {
  const precioEnCentavos = pesosACentavos(datos.precio)
  if (precioEnCentavos === null) throw new Error('Precio inválido')

  const respuesta = await apiClient.PATCH('/empresa/paquetes/{paqueteId}', {
    params: { path: { paqueteId } },
    body: {
      codigo: datos.codigo,
      precioEnCentavos,
    },
  })
  return esquemaPaqueteCatalogo.parse(respuesta)
}
