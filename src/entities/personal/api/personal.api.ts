import { apiClient } from '@/lib/api/client'

import {
  esquemaListaPersonal,
  esquemaRespuestaAltaPersonal,
  esquemaRespuestaPapeles,
  type DatosAltaPersonal,
  type DatosBajaPersonal,
  type DatosCambiarPapeles,
  type ListaPersonal,
  type PersonaPersonal,
  type RespuestaAltaPersonal,
  type RespuestaPapeles,
} from '../types'

export const POR_PAGINA_PERSONAL = 20

/** Lista paginada del personal vigente de la empresa, validada con Zod. */
export async function listarPersonal(
  { pagina, porPagina = POR_PAGINA_PERSONAL }: { pagina: number; porPagina?: number },
  signal?: AbortSignal,
): Promise<ListaPersonal> {
  const respuesta = await apiClient.GET('/empresa/personal', {
    params: { query: { pagina, porPagina } },
    signal,
  })
  return esquemaListaPersonal.parse(respuesta)
}

/** Recorre todas las páginas del personal vigente, con el tope de 50 por página del API. */
export async function listarTodoElPersonal(signal?: AbortSignal): Promise<PersonaPersonal[]> {
  const todos: PersonaPersonal[] = []
  for (let pagina = 1; ; pagina += 1) {
    const respuesta = await listarPersonal({ pagina, porPagina: 50 }, signal)
    todos.push(...respuesta.personal)
    if (respuesta.personal.length === 0 || todos.length >= respuesta.total) return todos
  }
}

/** Da de alta a una persona en el personal de la empresa. */
export async function darDeAltaPersonal(datos: DatosAltaPersonal): Promise<RespuestaAltaPersonal> {
  const respuesta = await apiClient.POST('/empresa/personal', {
    body: {
      codigo: datos.codigo,
      nombre: datos.nombre.trim(),
      correo: datos.correo.trim(),
      telefono: `+52${datos.telefono.trim()}`,
      papeles: datos.papeles,
    },
  })
  return esquemaRespuestaAltaPersonal.parse(respuesta)
}

/** Reemplaza los papeles de una persona del personal. */
export async function cambiarPapelesPersonal(
  personalId: string,
  datos: DatosCambiarPapeles,
): Promise<RespuestaPapeles> {
  const respuesta = await apiClient.PUT('/empresa/personal/{personalId}/papeles', {
    params: { path: { personalId } },
    body: {
      codigo: datos.codigo,
      papeles: datos.papeles,
    },
  })
  return esquemaRespuestaPapeles.parse(respuesta)
}

/** Da de baja a una persona del personal (204 sin cuerpo). */
export async function darDeBajaPersonal(personalId: string, datos: DatosBajaPersonal): Promise<void> {
  await apiClient.POST('/empresa/personal/{personalId}/baja', {
    params: { path: { personalId } },
    body: { codigo: datos.codigo },
  })
}
